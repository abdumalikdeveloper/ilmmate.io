/**
 * Stats router — engagement metrics for the dashboard.
 *
 * Endpoints:
 *   - getWeekly: last 7 days of activity (date + counters per day)
 *   - getStreak: current + longest streak, last activity day
 *   - getOverview: total cards, materials, quizzes for the user
 */

import { and, count, eq, gte } from '@ilmmate/db'
import {
  dailyActivity,
  document,
  flashcard,
  quizAttempt,
  user,
} from '@ilmmate/db/schema'
import { isNull } from '@ilmmate/db'
import { router, protectedProcedure } from '../trpc'

/** Returns array of YYYY-MM-DD strings for last `days` days (inclusive of today). */
function lastNDays(days: number): string[] {
  const result: string[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    result.push(day)
  }
  return result
}

export const statsRouter = router({
  /**
   * Returns last 7 days of activity counters.
   * Days with no activity get zeros — never gaps in the chart.
   */
  getWeekly: protectedProcedure.query(async ({ ctx }) => {
    const days = lastNDays(7)
    const earliestDay = days[0]!

    // Fetch all activity rows for the last 7 days
    const rows = await ctx.db.query.dailyActivity.findMany({
      where: (t, { and: andOp, eq: eqOp, gte: gteOp }) =>
        andOp(
          eqOp(t.userId, ctx.user.id),
          gteOp(t.day, earliestDay),
        ),
      columns: {
        day: true,
        cardsReviewed: true,
        quizzesTaken: true,
        materialsAdded: true,
      },
    })

    // Index by day for fast lookup
    const byDay = new Map(rows.map((r) => [r.day, r]))

    return days.map((day) => {
      const row = byDay.get(day)
      return {
        day,
        cardsReviewed: row?.cardsReviewed ?? 0,
        quizzesTaken: row?.quizzesTaken ?? 0,
        materialsAdded: row?.materialsAdded ?? 0,
        total:
          (row?.cardsReviewed ?? 0) +
          (row?.quizzesTaken ?? 0) +
          (row?.materialsAdded ?? 0),
      }
    })
  }),

  /** Current streak + longest. */
  getStreak: protectedProcedure.query(async ({ ctx }) => {
    const u = await ctx.db.query.user.findFirst({
      where: eq(user.id, ctx.user.id),
      columns: {
        currentStreak: true,
        longestStreak: true,
        lastStreakDay: true,
      },
    })

    // Check if streak should be considered "alive". If lastStreakDay is
    // neither today nor yesterday, the streak is broken (will reset on
    // next activity).
    const today = new Date()
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`

    const isAlive =
      u?.lastStreakDay === todayStr || u?.lastStreakDay === yesterdayStr

    return {
      current: isAlive ? (u?.currentStreak ?? 0) : 0,
      longest: u?.longestStreak ?? 0,
      lastDay: u?.lastStreakDay ?? null,
      activeToday: u?.lastStreakDay === todayStr,
    }
  }),

  /** Big-picture counters for the dashboard. */
  getOverview: protectedProcedure.query(async ({ ctx }) => {
    const [materialsRow, cardsRow, quizzesRow] = await Promise.all([
      ctx.db
        .select({ value: count() })
        .from(document)
        .where(
          and(eq(document.userId, ctx.user.id), isNull(document.deletedAt)),
        ),
      ctx.db
        .select({ value: count() })
        .from(flashcard)
        .where(
          and(
            eq(flashcard.userId, ctx.user.id),
            isNull(flashcard.deletedAt),
          ),
        ),
      ctx.db
        .select({ value: count() })
        .from(quizAttempt)
        .where(eq(quizAttempt.userId, ctx.user.id)),
    ])

    return {
      materials: materialsRow[0]?.value ?? 0,
      cards: cardsRow[0]?.value ?? 0,
      quizzes: quizzesRow[0]?.value ?? 0,
    }
  }),
})
