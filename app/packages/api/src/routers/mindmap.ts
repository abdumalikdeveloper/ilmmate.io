/**
 * Mind map router.
 *
 * Endpoints:
 *   - generate(documentId) — AI creates mermaid mindmap, saves it
 *   - get(mindMapId) — fetch one mind map
 *   - listForDocument(documentId) — history
 *   - delete(mindMapId) — soft delete (sets deletedAt — but schema doesn't
 *     have soft delete; we do hard delete for v1)
 */

import { z } from 'zod'
import { TRPCError } from '@trpc/server'
import { and, desc, eq } from '@ilmmate/db'
import { document, mindMap } from '@ilmmate/db/schema'
import { generateMindMap } from '@ilmmate/ai'
import { router, protectedProcedure } from '../trpc'

export const mindMapRouter = router({
  generate: protectedProcedure
    .input(z.object({ documentId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const doc = await ctx.db.query.document.findFirst({
        where: and(
          eq(document.id, input.documentId),
          eq(document.userId, ctx.user.id),
        ),
        columns: { id: true, title: true, rawText: true, status: true },
      })

      if (!doc) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Material topilmadi.' })
      }
      if (doc.status !== 'ready' || !doc.rawText) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Material hali tayyor emas.',
        })
      }

      let generated
      try {
        generated = await generateMindMap({
          documentTitle: doc.title,
          sourceText: doc.rawText,
        })
      } catch (err) {
        console.error('[generateMindMap] AI error:', err)
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message:
            err instanceof Error
              ? err.message
              : 'Aqliy xarita yaratib bo\'lmadi. Yana urinib ko\'ring.',
        })
      }

      const [inserted] = await ctx.db
        .insert(mindMap)
        .values({
          userId: ctx.user.id,
          documentId: doc.id,
          title: generated.mindMap.title,
          graphJson: {
            format: 'mermaid',
            source: generated.mindMap.mermaid,
          },
        })
        .returning({ id: mindMap.id })

      if (!inserted) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Aqliy xarita saqlanmadi.',
        })
      }

      return { mindMapId: inserted.id }
    }),

  get: protectedProcedure
    .input(z.object({ mindMapId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const m = await ctx.db.query.mindMap.findFirst({
        where: and(
          eq(mindMap.id, input.mindMapId),
          eq(mindMap.userId, ctx.user.id),
        ),
      })
      if (!m) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Aqliy xarita topilmadi.',
        })
      }

      const graph = m.graphJson as { format: string; source: string } | null
      if (!graph || graph.format !== 'mermaid') {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Aqliy xarita formatini tushuna olmadim.',
        })
      }

      return {
        id: m.id,
        title: m.title,
        documentId: m.documentId,
        mermaid: graph.source,
        createdAt: m.createdAt,
      }
    }),

  listForDocument: protectedProcedure
    .input(z.object({ documentId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.query.mindMap.findMany({
        where: and(
          eq(mindMap.documentId, input.documentId),
          eq(mindMap.userId, ctx.user.id),
        ),
        orderBy: [desc(mindMap.createdAt)],
        columns: { id: true, title: true, createdAt: true },
      })
    }),

  delete: protectedProcedure
    .input(z.object({ mindMapId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.query.mindMap.findFirst({
        where: and(
          eq(mindMap.id, input.mindMapId),
          eq(mindMap.userId, ctx.user.id),
        ),
        columns: { id: true },
      })
      if (!existing) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Aqliy xarita topilmadi.',
        })
      }
      await ctx.db.delete(mindMap).where(eq(mindMap.id, input.mindMapId))
      return { success: true }
    }),
})
