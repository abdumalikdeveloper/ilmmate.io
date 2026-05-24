/**
 * GET /api/cron/daily-reminders
 *
 * Sends daily Telegram reminders to users who linked their Telegram:
 *   - Cards due today → review reminder
 *   - Active streak but no activity today → streak-at-risk reminder
 *
 * Protected by a secret: pass `?secret=<CRON_SECRET>` or an
 * `Authorization: Bearer <CRON_SECRET>` header. In production, schedule this
 * with Vercel Cron (e.g. once every morning). Locally, call it manually:
 *   curl "http://localhost:3001/api/cron/daily-reminders?secret=..."
 *
 * Best-effort: per-user failures are logged and skipped.
 */

import { NextRequest, NextResponse } from 'next/server'
import { serverEnv } from '@ilmmate/env/server'
import { db, eq, and, isNull, lte, sql } from '@ilmmate/db'
import { telegramAccount, flashcard, user } from '@ilmmate/db/schema'
import { notifyDailyReview, notifyStreakAtRisk } from '@ilmmate/auth/notify'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function authorized(req: NextRequest): boolean {
  const secret = serverEnv.CRON_SECRET
  if (!secret) return false // must be configured
  const url = new URL(req.url)
  if (url.searchParams.get('secret') === secret) return true
  const auth = req.headers.get('authorization')
  return auth === `Bearer ${secret}`
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)
  const todayStr = new Date().toISOString().slice(0, 10)

  // All users who linked Telegram
  const linked = await db
    .select({ userId: telegramAccount.userId })
    .from(telegramAccount)

  let reviewSent = 0
  let streakSent = 0

  for (const { userId } of linked) {
    try {
      // Cards due today
      const dueRow = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(flashcard)
        .where(
          and(
            eq(flashcard.userId, userId),
            isNull(flashcard.deletedAt),
            lte(flashcard.dueAt, new Date()),
          ),
        )
      const dueCount = dueRow[0]?.count ?? 0

      if (dueCount > 0) {
        await notifyDailyReview(userId, dueCount)
        reviewSent++
      }

      // Streak at risk: has a streak, but last active day is not today
      const u = await db.query.user.findFirst({
        where: eq(user.id, userId),
        columns: { currentStreak: true, lastStreakDay: true },
      })
      if (
        u &&
        (u.currentStreak ?? 0) > 0 &&
        u.lastStreakDay !== todayStr
      ) {
        await notifyStreakAtRisk(userId, u.currentStreak ?? 0)
        streakSent++
      }
    } catch (err) {
      console.error('[daily-reminders] user', userId, err)
    }
  }

  return NextResponse.json({
    ok: true,
    linkedUsers: linked.length,
    reviewSent,
    streakSent,
  })
}
