/**
 * Notes router — CRUD for hand-written notes attached to materials.
 *
 * Endpoints:
 *   - create({ documentId?, title, contentMd })
 *   - update({ id, title?, contentMd? })
 *   - delete({ id }) — soft delete
 *   - listForDocument({ documentId })
 *   - list() — all user's notes (for future Notes page)
 *   - get({ id })
 */

import { z } from 'zod'
import { TRPCError } from '@trpc/server'
import { and, desc, eq, isNull } from '@ilmmate/db'
import { note, document } from '@ilmmate/db/schema'
import { router, protectedProcedure } from '../trpc'

const TITLE_MAX = 200
const CONTENT_MAX = 50_000

export const noteRouter = router({
  /** Create a note. documentId is optional — global notes possible. */
  create: protectedProcedure
    .input(
      z.object({
        documentId: z.string().uuid().optional(),
        title: z.string().min(1).max(TITLE_MAX),
        contentMd: z.string().min(1).max(CONTENT_MAX),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // If documentId provided, verify ownership
      if (input.documentId) {
        const doc = await ctx.db.query.document.findFirst({
          where: and(
            eq(document.id, input.documentId),
            eq(document.userId, ctx.user.id),
          ),
          columns: { id: true },
        })
        if (!doc) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Material topilmadi.',
          })
        }
      }

      const [created] = await ctx.db
        .insert(note)
        .values({
          userId: ctx.user.id,
          documentId: input.documentId,
          title: input.title.trim(),
          contentMd: input.contentMd.trim(),
        })
        .returning({ id: note.id })

      return { noteId: created?.id }
    }),

  /** Update a note. Title and content both optional. */
  update: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        title: z.string().min(1).max(TITLE_MAX).optional(),
        contentMd: z.string().min(1).max(CONTENT_MAX).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Verify ownership
      const existing = await ctx.db.query.note.findFirst({
        where: and(
          eq(note.id, input.id),
          eq(note.userId, ctx.user.id),
          isNull(note.deletedAt),
        ),
        columns: { id: true },
      })
      if (!existing) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Izoh topilmadi.' })
      }

      const updates: Record<string, unknown> = { updatedAt: new Date() }
      if (input.title !== undefined) updates.title = input.title.trim()
      if (input.contentMd !== undefined) updates.contentMd = input.contentMd.trim()

      await ctx.db.update(note).set(updates).where(eq(note.id, input.id))
      return { success: true }
    }),

  /** Soft delete. */
  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.query.note.findFirst({
        where: and(
          eq(note.id, input.id),
          eq(note.userId, ctx.user.id),
          isNull(note.deletedAt),
        ),
        columns: { id: true },
      })
      if (!existing) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Izoh topilmadi.' })
      }

      await ctx.db
        .update(note)
        .set({ deletedAt: new Date() })
        .where(eq(note.id, input.id))

      return { success: true }
    }),

  listForDocument: protectedProcedure
    .input(z.object({ documentId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.query.note.findMany({
        where: and(
          eq(note.documentId, input.documentId),
          eq(note.userId, ctx.user.id),
          isNull(note.deletedAt),
        ),
        orderBy: [desc(note.updatedAt)],
        columns: {
          id: true,
          title: true,
          contentMd: true,
          updatedAt: true,
        },
      })
    }),

  list: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.query.note.findMany({
      where: and(eq(note.userId, ctx.user.id), isNull(note.deletedAt)),
      orderBy: [desc(note.updatedAt)],
      columns: {
        id: true,
        title: true,
        documentId: true,
        updatedAt: true,
      },
    })
  }),

  get: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const n = await ctx.db.query.note.findFirst({
        where: and(
          eq(note.id, input.id),
          eq(note.userId, ctx.user.id),
          isNull(note.deletedAt),
        ),
      })
      if (!n) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Izoh topilmadi.' })
      }
      return n
    }),
})
