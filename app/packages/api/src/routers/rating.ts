/**
 * Rating router — material ratings + reviews.
 *
 * Endpoints:
 *   - rate({ documentId, stars, comment? }) — create or update my rating
 *   - delete({ documentId }) — remove my rating
 *   - listForDocument({ documentId, limit? }) — public, paginated reviews
 *   - getSummary({ documentId }) — avg stars, count, my rating
 *   - getMyRating({ documentId }) — what did I rate it?
 */

import { z } from 'zod'
import { and, desc, eq, isNotNull, sql } from '@ilmmate/db'
import {
  document,
  materialRating,
  user as userTable,
} from '@ilmmate/db/schema'
import { router, protectedProcedure, publicProcedure } from '../trpc'
import { TRPCError } from '@trpc/server'

export const ratingRouter = router({
  /**
   * Create or update a rating for a public document.
   * Idempotent — uses UPSERT semantics via existence check.
   */
  rate: protectedProcedure
    .input(
      z.object({
        documentId: z.string().uuid(),
        stars: z.number().int().min(1).max(5),
        comment: z.string().max(500).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Verify document is public
      const doc = await ctx.db.query.document.findFirst({
        where: and(
          eq(document.id, input.documentId),
          eq(document.isPublic, 1),
        ),
        columns: { id: true, userId: true },
      })
      if (!doc) throw new TRPCError({ code: 'NOT_FOUND' })

      // Can't rate your own material
      if (doc.userId === ctx.user.id) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: "O'zingiznikini baholay olmaysiz",
        })
      }

      const comment = input.comment?.trim() || null

      const existing = await ctx.db.query.materialRating.findFirst({
        where: and(
          eq(materialRating.userId, ctx.user.id),
          eq(materialRating.documentId, input.documentId),
        ),
      })

      if (existing) {
        await ctx.db
          .update(materialRating)
          .set({
            stars: input.stars,
            comment,
            updatedAt: new Date(),
          })
          .where(eq(materialRating.id, existing.id))
        return { updated: true }
      }

      await ctx.db.insert(materialRating).values({
        userId: ctx.user.id,
        documentId: input.documentId,
        stars: input.stars,
        comment,
      })
      return { updated: false }
    }),

  delete: protectedProcedure
    .input(z.object({ documentId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .delete(materialRating)
        .where(
          and(
            eq(materialRating.userId, ctx.user.id),
            eq(materialRating.documentId, input.documentId),
          ),
        )
      return { success: true }
    }),

  /** Public summary: avg stars + count. Always cheap. */
  getSummary: publicProcedure
    .input(z.object({ documentId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({
          avg: sql<number>`coalesce(avg(${materialRating.stars}), 0)::float`,
          count: sql<number>`count(*)::int`,
        })
        .from(materialRating)
        .where(eq(materialRating.documentId, input.documentId))

      // Distribution (how many of each star count)
      const dist = await ctx.db
        .select({
          stars: materialRating.stars,
          count: sql<number>`count(*)::int`,
        })
        .from(materialRating)
        .where(eq(materialRating.documentId, input.documentId))
        .groupBy(materialRating.stars)

      const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
      for (const d of dist) {
        if (d.stars >= 1 && d.stars <= 5) {
          distribution[d.stars as 1 | 2 | 3 | 4 | 5] = d.count
        }
      }

      return {
        avg: row?.avg ?? 0,
        count: row?.count ?? 0,
        distribution,
      }
    }),

  /** My rating for a document (if any). */
  getMyRating: protectedProcedure
    .input(z.object({ documentId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const row = await ctx.db.query.materialRating.findFirst({
        where: and(
          eq(materialRating.userId, ctx.user.id),
          eq(materialRating.documentId, input.documentId),
        ),
        columns: {
          stars: true,
          comment: true,
          createdAt: true,
          updatedAt: true,
        },
      })
      return row ?? null
    }),

  /** Public list of reviews (only those with comments). */
  listForDocument: publicProcedure
    .input(
      z.object({
        documentId: z.string().uuid(),
        limit: z.number().int().min(1).max(50).default(20),
      }),
    )
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db
        .select({
          id: materialRating.id,
          stars: materialRating.stars,
          comment: materialRating.comment,
          createdAt: materialRating.createdAt,
          username: userTable.username,
          name: userTable.name,
          image: userTable.image,
        })
        .from(materialRating)
        .innerJoin(userTable, eq(materialRating.userId, userTable.id))
        .where(
          and(
            eq(materialRating.documentId, input.documentId),
            isNotNull(materialRating.comment),
          ),
        )
        .orderBy(desc(materialRating.createdAt))
        .limit(input.limit)

      return rows
    }),
})
