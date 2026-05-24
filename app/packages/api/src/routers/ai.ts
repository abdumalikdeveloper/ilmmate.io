/**
 * AI router — on-demand AI utilities (ELI5, real-life examples).
 *
 * These endpoints cache results in ai_explanation to avoid double-charging
 * the API for the same input within reasonable time. Cache is per-user.
 *
 * Rate limiting: each user can call these N times per day total (across both).
 * Limit: 20/day for free tier (TBD via tier check in Phase 9).
 */

import { z } from 'zod'
import { createHash } from 'crypto'
import { and, eq, sql, gte } from '@ilmmate/db'
import { aiExplanation } from '@ilmmate/db/schema'
import { generateEli5, generateRealLifeExamples } from '@ilmmate/ai'
import { router, protectedProcedure } from '../trpc'
import { TRPCError } from '@trpc/server'

const DAILY_AI_HELP_CAP = 20

/** Stable hash for cache key */
function hashInput(text: string): string {
  return createHash('sha256').update(text.trim().toLowerCase()).digest('hex')
}

/** Check today's AI help count for spam protection. */
async function checkDailyCap(
  db: typeof import('@ilmmate/db').db,
  userId: string,
): Promise<void> {
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)

  const row = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(aiExplanation)
    .where(
      and(
        eq(aiExplanation.userId, userId),
        gte(aiExplanation.createdAt, startOfDay),
      ),
    )

  const count = row[0]?.count ?? 0
  if (count >= DAILY_AI_HELP_CAP) {
    throw new TRPCError({
      code: 'TOO_MANY_REQUESTS',
      message: `Bugun ${DAILY_AI_HELP_CAP} marta AI yordami ishlatildi. Ertaga davom eting.`,
    })
  }
}

export const aiRouter = router({
  /**
   * ELI5 — simplify a concept.
   * Cached: subsequent calls with the same input return cached result.
   */
  eli5: protectedProcedure
    .input(
      z.object({
        text: z.string().min(5).max(2000),
        documentId: z.string().uuid().optional(),
        context: z.string().max(200).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const hash = hashInput(input.text)

      // Try cache first
      const cached = await ctx.db.query.aiExplanation.findFirst({
        where: and(
          eq(aiExplanation.userId, ctx.user.id),
          eq(aiExplanation.kind, 'eli5'),
          eq(aiExplanation.inputHash, hash),
        ),
        orderBy: (t, { desc }) => [desc(t.createdAt)],
      })
      if (cached) {
        return cached.outputJson as { explanation: string; analogy: string }
      }

      await checkDailyCap(ctx.db, ctx.user.id)

      const result = await generateEli5(input.text, input.context)

      // Cache for next time
      try {
        await ctx.db.insert(aiExplanation).values({
          userId: ctx.user.id,
          documentId: input.documentId ?? null,
          kind: 'eli5',
          inputHash: hash,
          inputText: input.text.slice(0, 1000),
          outputJson: result,
        })
      } catch (err) {
        // Cache write failure is non-fatal
        console.warn('[eli5 cache] insert failed:', err)
      }

      return result
    }),

  /**
   * Real-life examples — generate concrete analogies for a concept.
   */
  examples: protectedProcedure
    .input(
      z.object({
        text: z.string().min(5).max(2000),
        documentId: z.string().uuid().optional(),
        context: z.string().max(200).optional(),
        count: z.number().int().min(1).max(3).default(2),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const hash = hashInput(input.text + `|count=${input.count}`)

      const cached = await ctx.db.query.aiExplanation.findFirst({
        where: and(
          eq(aiExplanation.userId, ctx.user.id),
          eq(aiExplanation.kind, 'examples'),
          eq(aiExplanation.inputHash, hash),
        ),
        orderBy: (t, { desc }) => [desc(t.createdAt)],
      })
      if (cached) {
        return cached.outputJson as {
          examples: Array<{ scene: string; story: string }>
        }
      }

      await checkDailyCap(ctx.db, ctx.user.id)

      const result = await generateRealLifeExamples(
        input.text,
        input.context,
        input.count,
      )

      try {
        await ctx.db.insert(aiExplanation).values({
          userId: ctx.user.id,
          documentId: input.documentId ?? null,
          kind: 'examples',
          inputHash: hash,
          inputText: input.text.slice(0, 1000),
          outputJson: result,
        })
      } catch (err) {
        console.warn('[examples cache] insert failed:', err)
      }

      return result
    }),
})
