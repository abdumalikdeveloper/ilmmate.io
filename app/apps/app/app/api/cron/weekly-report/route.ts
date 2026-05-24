/**
 * GET /api/cron/weekly-report
 *
 * Sends a weekly summary (cards reviewed, minutes studied, Nur earned over
 * the last 7 days) to users who linked Telegram. Schedule once a week in
 * production (e.g. Sunday evening) via Vercel Cron. Locally:
 *   curl "http://localhost:3001/api/cron/weekly-report?secret=..."
 *
 * Protected by CRON_SECRET (query param or Bearer header). Best-effort.
 */

import { NextRequest, NextResponse } from 'next/server'
import { serverEnv } from '@ilmmate/env/server'
import { db, eq, and, gte, sql } from '@ilmmate/db'
import {
  telegramAccount,
  dailyActivity,
  nurTransaction,
} from '@ilmmate/db/schema'
import { notifyWeeklyReport } from '@ilmmate/auth/notify'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function authorized(req: NextRequest): boolean {
  const secret = serverEnv.CRON_SECRET
  if (!secret) return false
  const url = new URL(req.url)
  if (url.searchParams.get('secret') === secret) return true
  const auth = req.headers.get('authorization')
  return auth === `Bearer ${secret}`
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const weekAgo = new Date()
  weekAgo.setDate(weekAgo.getDate() - 7)
  const weekAgoDay = weekAgo.toISOString().slice(0, 10)

  const linked = await db
    .select({ userId: telegramAccount.userId })
    .from(telegramAccount)

  let sent = 0

  for (const { userId } of linked) {
    try {
      // Cards reviewed in the last 7 days (from daily_activity)
      const activityRows = await db
        .select({
          cards: sql<number>`coalesce(sum(${dailyActivity.cardsReviewed}), 0)::int`,
        })
        .from(dailyActivity)
        .where(
          and(
            eq(dailyActivity.userId, userId),
            gte(dailyActivity.day, weekAgoDay),
          ),
        )
      const cardsReviewed = activityRows[0]?.cards ?? 0

      // Nur earned in the last 7 days
      const nurRows = await db
        .select({
          earned: sql<number>`coalesce(sum(${nurTransaction.delta}), 0)::int`,
        })
        .from(nurTransaction)
        .where(
          and(
            eq(nurTransaction.userId, userId),
            gte(nurTransaction.createdAt, weekAgo),
            sql`${nurTransaction.delta} > 0`,
          ),
        )
      const nurEarned = nurRows[0]?.earned ?? 0

      // Rough minutes estimate: ~0.5 min per card (placeholder until we track time)
      const minutesStudied = Math.round(cardsReviewed * 0.5)

      // Only message users who did something this week
      if (cardsReviewed === 0 && nurEarned === 0) continue

      await notifyWeeklyReport(userId, {
        cardsReviewed,
        minutesStudied,
        nurEarned,
      })
      sent++
    } catch (err) {
      console.error('[weekly-report] user', userId, err)
    }
  }

  return NextResponse.json({ ok: true, linkedUsers: linked.length, sent })
}
