/**
 * Saved router — formula & definition saver.
 *
 * Lets users bookmark important snippets from materials (formulas,
 * definitions, theorems). Stored separately from notes so they form
 * a quick-reference library.
 *
 * Endpoints:
 *   - create({ label, content, kind, documentId?, tags? })
 *   - list({ kind?, search? })  → user's saved items, newest first
 *   - update({ id, label?, content?, kind?, tags? })
 *   - delete({ id })
 */

import { z } from 'zod'
import { and, desc, eq, ilike, or, sql } from '@ilmmate/db'
import { formulaEntry } from '@ilmmate/db/schema'
import { router, protectedProcedure } from '../trpc'
import { TRPCError } from '@trpc/server'

const KIND = z.enum(['formula', 'definition', 'theorem'])

export const savedRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        label: z.string().min(1).max(200),
        content: z.string().min(1).max(5000),
        kind: KIND.default('formula'),
        documentId: z.string().uuid().optional(),
        tags: z.array(z.string().max(30)).max(8).default([]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .insert(formulaEntry)
        .values({
          userId: ctx.user.id,
          label: input.label.trim(),
          content: input.content.trim(),
          kind: input.kind,
          documentId: input.documentId ?? null,
          tags: input.tags,
        })
        .returning({ id: formulaEntry.id })
      return { id: row!.id }
    }),

  list: protectedProcedure
    .input(
      z
        .object({
          kind: KIND.optional(),
          search: z.string().max(100).optional(),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      const conditions = [eq(formulaEntry.userId, ctx.user.id)]
      if (input?.kind) {
        conditions.push(eq(formulaEntry.kind, input.kind))
      }
      if (input?.search && input.search.trim().length > 0) {
        const q = `%${input.search.trim()}%`
        conditions.push(
          or(
            ilike(formulaEntry.label, q),
            ilike(formulaEntry.content, q),
          )!,
        )
      }

      const rows = await ctx.db
        .select({
          id: formulaEntry.id,
          label: formulaEntry.label,
          content: formulaEntry.content,
          kind: formulaEntry.kind,
          documentId: formulaEntry.documentId,
          tags: formulaEntry.tags,
          createdAt: formulaEntry.createdAt,
        })
        .from(formulaEntry)
        .where(and(...conditions))
        .orderBy(desc(formulaEntry.createdAt))
        .limit(200)

      return rows
    }),

  counts: protectedProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        kind: formulaEntry.kind,
        count: sql<number>`count(*)::int`,
      })
      .from(formulaEntry)
      .where(eq(formulaEntry.userId, ctx.user.id))
      .groupBy(formulaEntry.kind)

    const counts = { formula: 0, definition: 0, theorem: 0, all: 0 }
    for (const r of rows) {
      if (r.kind === 'formula') counts.formula = r.count
      else if (r.kind === 'definition') counts.definition = r.count
      else if (r.kind === 'theorem') counts.theorem = r.count
      counts.all += r.count
    }
    return counts
  }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        label: z.string().min(1).max(200).optional(),
        content: z.string().min(1).max(5000).optional(),
        kind: KIND.optional(),
        tags: z.array(z.string().max(30)).max(8).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...patch } = input
      const owned = await ctx.db.query.formulaEntry.findFirst({
        where: and(
          eq(formulaEntry.id, id),
          eq(formulaEntry.userId, ctx.user.id),
        ),
        columns: { id: true },
      })
      if (!owned) throw new TRPCError({ code: 'NOT_FOUND' })

      await ctx.db
        .update(formulaEntry)
        .set(patch)
        .where(eq(formulaEntry.id, id))
      return { success: true }
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const result = await ctx.db
        .delete(formulaEntry)
        .where(
          and(
            eq(formulaEntry.id, input.id),
            eq(formulaEntry.userId, ctx.user.id),
          ),
        )
        .returning({ id: formulaEntry.id })
      if (result.length === 0)
        throw new TRPCError({ code: 'NOT_FOUND' })
      return { success: true }
    }),
})
