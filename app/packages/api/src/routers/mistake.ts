/**
 * Mistake router — "Xatolar daftari".
 *
 * Auto-populated from quiz submissions (wrong answers).
 * Users can:
 *   - List mistakes (filter: unresolved / all)
 *   - Mark as resolved (after reviewing)
 *   - Delete
 *   - Manually add (rare — power user feature)
 */

import { z } from 'zod'
import { and, desc, eq, isNull, sql } from '@ilmmate/db'
import { mistake } from '@ilmmate/db/schema'
import { router, protectedProcedure } from '../trpc'
import { TRPCError } from '@trpc/server'

export const mistakeRouter = router({
  /**
   * List all mistakes for the current user.
   * Default: unresolved first, then resolved.
   */
  list: protectedProcedure
    .input(
      z
        .object({
          filter: z.enum(['unresolved', 'all', 'resolved']).default('unresolved'),
          limit: z.number().int().min(1).max(200).default(100),
        })
        .default({ filter: 'unresolved' as const, limit: 100 }),
    )
    .query(async ({ ctx, input }) => {
      const where =
        input.filter === 'unresolved'
          ? and(eq(mistake.userId, ctx.user.id), isNull(mistake.resolvedAt))
          : input.filter === 'resolved'
            ? and(
                eq(mistake.userId, ctx.user.id),
                sql`${mistake.resolvedAt} IS NOT NULL`,
              )
            : eq(mistake.userId, ctx.user.id)

      return ctx.db.query.mistake.findMany({
        where,
        orderBy: [desc(mistake.createdAt)],
        limit: input.limit,
      })
    }),

  /** Counts for the dashboard widget — unresolved + total. */
  counts: protectedProcedure.query(async ({ ctx }) => {
    const totalRow = await ctx.db
      .select({ count: sql<number>`count(*)::int` })
      .from(mistake)
      .where(eq(mistake.userId, ctx.user.id))
    const unresolvedRow = await ctx.db
      .select({ count: sql<number>`count(*)::int` })
      .from(mistake)
      .where(
        and(eq(mistake.userId, ctx.user.id), isNull(mistake.resolvedAt)),
      )
    return {
      total: totalRow[0]?.count ?? 0,
      unresolved: unresolvedRow[0]?.count ?? 0,
    }
  }),

  /** Mark a mistake as resolved. */
  resolve: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const result = await ctx.db
        .update(mistake)
        .set({ resolvedAt: new Date() })
        .where(and(eq(mistake.id, input.id), eq(mistake.userId, ctx.user.id)))
        .returning({ id: mistake.id })
      if (!result[0]) throw new TRPCError({ code: 'NOT_FOUND' })
      return { success: true }
    }),

  /** Mark a mistake as unresolved (undo). */
  unresolve: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .update(mistake)
        .set({ resolvedAt: null })
        .where(and(eq(mistake.id, input.id), eq(mistake.userId, ctx.user.id)))
      return { success: true }
    }),

  /** Delete a mistake permanently. */
  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .delete(mistake)
        .where(and(eq(mistake.id, input.id), eq(mistake.userId, ctx.user.id)))
      return { success: true }
    }),

  /** Manually add a mistake (power user feature, rarely used). */
  add: protectedProcedure
    .input(
      z.object({
        question: z.string().min(3).max(2000),
        userAnswer: z.string().max(2000).optional(),
        correctAnswer: z.string().min(1).max(2000),
        explanation: z.string().max(2000).optional(),
        documentId: z.string().uuid().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .insert(mistake)
        .values({
          userId: ctx.user.id,
          documentId: input.documentId ?? null,
          source: 'manual',
          question: input.question,
          userAnswer: input.userAnswer ?? null,
          correctAnswer: input.correctAnswer,
          explanation: input.explanation ?? null,
        })
        .returning({ id: mistake.id })
      return { id: row!.id }
    }),
})
