/**
 * Nur router — read-only endpoints for showing balance, level, and history.
 */

import { z } from 'zod'
import { and, desc, eq, gte, sql } from '@ilmmate/db'
import { nurTransaction, user } from '@ilmmate/db/schema'
import { router, protectedProcedure } from '../trpc'
import {
  NUR_LEVELS,
  getLevelFor,
  getNextLevel,
  getProgressToNext,
} from '../nur-levels'

export const nurRouter = router({
  /**
   * Get current balance + level + progress to next.
   * This is THE endpoint the avatar ring + profile use.
   */
  getStatus: protectedProcedure.query(async ({ ctx }) => {
    const u = await ctx.db.query.user.findFirst({
      where: eq(user.id, ctx.user.id),
      columns: { nurBalance: true },
    })

    const balance = u?.nurBalance ?? 0
    const level = getLevelFor(balance)
    const next = getNextLevel(balance)
    const progress = getProgressToNext(balance)

    // Today's earnings — for showing "X / 200 daily cap" in profile
    const startOfToday = new Date()
    startOfToday.setHours(0, 0, 0, 0)
    const todayRow = await ctx.db
      .select({
        sum: sql<number>`coalesce(sum(${nurTransaction.delta}), 0)::int`,
      })
      .from(nurTransaction)
      .where(
        and(
          eq(nurTransaction.userId, ctx.user.id),
          gte(nurTransaction.createdAt, startOfToday),
          sql`${nurTransaction.delta} > 0`,
        ),
      )
    const earnedToday = todayRow[0]?.sum ?? 0

    return {
      balance,
      earnedToday,
      level: {
        key: level.key,
        index: level.index,
        name: level.name,
        tagline: level.tagline,
        color: level.color,
        glow: level.glow,
        threshold: level.threshold,
      },
      next: next
        ? {
            key: next.key,
            index: next.index,
            name: next.name,
            color: next.color,
            threshold: next.threshold,
            nurNeeded: next.threshold - balance,
          }
        : null,
      progressToNext: progress, // 0-1
    }
  }),

  /** Last N transactions for the profile history page. */
  getHistory: protectedProcedure
    .input(
      z.object({
        limit: z.number().int().min(1).max(100).default(30),
      }),
    )
    .query(async ({ ctx, input }) => {
      return ctx.db.query.nurTransaction.findMany({
        where: eq(nurTransaction.userId, ctx.user.id),
        orderBy: [desc(nurTransaction.createdAt)],
        limit: input.limit,
        columns: {
          id: true,
          delta: true,
          reason: true,
          refType: true,
          createdAt: true,
        },
      })
    }),

  /** Catalog of all levels — for the profile page progression display. */
  getLevels: protectedProcedure.query(() => {
    return NUR_LEVELS.map((l) => ({
      key: l.key,
      index: l.index,
      name: l.name,
      tagline: l.tagline,
      threshold: l.threshold,
      color: l.color,
      glow: l.glow,
    }))
  }),
})
