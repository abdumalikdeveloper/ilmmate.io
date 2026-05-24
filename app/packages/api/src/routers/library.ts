/**
 * Library router — public material kutubxonasi.
 *
 * Endpoints:
 *   - publish(documentId, subject, gradeLevel?, description) — make public
 *   - unpublish(documentId) — make private again
 *   - explore({ subject?, gradeLevel?, search?, sort? }) — browse public catalog
 *   - save(documentId) — copy a public material to your own javon
 *   - getPublicMeta(documentId) — view a public material's info
 */

import { z } from 'zod'
import { and, desc, eq, ilike, isNotNull, or, sql } from '@ilmmate/db'
import {
  document,
  documentSave,
  flashcard,
  materialRating,
  summary,
  user as userTable,
} from '@ilmmate/db/schema'
import { router, protectedProcedure, publicProcedure } from '../trpc'
import { TRPCError } from '@trpc/server'
import { recordActivity } from '../activity-feed'

// Subjects we accept — mostly aligned with O'zbek school/uni subjects
const SUBJECTS = [
  'matematika',
  'fizika',
  'kimyo',
  'biologiya',
  'tarix',
  'geografiya',
  'adabiyot',
  'ona-tili',
  'ingliz-tili',
  'rus-tili',
  'arab-tili',
  'informatika',
  'iqtisod',
  'huquq',
  'falsafa',
  'psixologiya',
  'tibbiyot',
  'muhandislik',
  'dtm',
  'ielts',
  'sat',
  'boshqa',
] as const

export type Subject = (typeof SUBJECTS)[number]

const GRADE_LEVELS = [
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  '11',
  'oliy',
  'umumiy',
] as const

export const libraryRouter = router({
  /** Make a material public in the library. */
  publish: protectedProcedure
    .input(
      z.object({
        documentId: z.string().uuid(),
        subject: z.enum(SUBJECTS),
        gradeLevel: z.enum(GRADE_LEVELS).optional(),
        description: z.string().min(20).max(500),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Verify ownership
      const doc = await ctx.db.query.document.findFirst({
        where: and(
          eq(document.id, input.documentId),
          eq(document.userId, ctx.user.id),
        ),
        columns: { id: true, status: true },
      })
      if (!doc) throw new TRPCError({ code: 'NOT_FOUND' })
      if (doc.status !== 'ready') {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Faqat tayyor materialni ulashish mumkin',
        })
      }

      await ctx.db
        .update(document)
        .set({
          isPublic: 1,
          publishedAt: new Date(),
          subject: input.subject,
          gradeLevel: input.gradeLevel ?? null,
          publicDescription: input.description.trim(),
        })
        .where(eq(document.id, input.documentId))

      // Record for feed
      void recordActivity(ctx.db, ctx.user.id, 'material_publish', {
        documentId: input.documentId,
        subject: input.subject,
      }).catch((err) => console.error('[activity:publish]', err))

      return { success: true }
    }),

  /** Revert a public material to private. */
  unpublish: protectedProcedure
    .input(z.object({ documentId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const doc = await ctx.db.query.document.findFirst({
        where: and(
          eq(document.id, input.documentId),
          eq(document.userId, ctx.user.id),
        ),
        columns: { id: true },
      })
      if (!doc) throw new TRPCError({ code: 'NOT_FOUND' })

      await ctx.db
        .update(document)
        .set({ isPublic: 0, publishedAt: null })
        .where(eq(document.id, input.documentId))

      return { success: true }
    }),

  /** Browse the public catalog. Accessible without login. */
  explore: publicProcedure
    .input(
      z
        .object({
          subject: z.enum(SUBJECTS).optional(),
          gradeLevel: z.enum(GRADE_LEVELS).optional(),
          search: z.string().max(100).optional(),
          sort: z
            .enum(['recent', 'popular', 'most-saved', 'top-rated'])
            .default('recent'),
          limit: z.number().int().min(1).max(50).default(30),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      const sort = input?.sort ?? 'recent'
      const limit = input?.limit ?? 30

      const conditions = [
        eq(document.isPublic, 1),
        isNotNull(document.publishedAt),
      ]
      if (input?.subject) {
        conditions.push(eq(document.subject, input.subject))
      }
      if (input?.gradeLevel) {
        conditions.push(eq(document.gradeLevel, input.gradeLevel))
      }
      if (input?.search && input.search.trim().length >= 2) {
        const q = `%${input.search.trim()}%`
        conditions.push(
          or(
            ilike(document.title, q),
            ilike(document.publicDescription, q),
          )!,
        )
      }

      const orderBy =
        sort === 'popular'
          ? desc(document.viewCount)
          : sort === 'most-saved'
            ? desc(document.saveCount)
            : sort === 'top-rated'
              ? sql`avg(${materialRating.stars}) desc nulls last`
              : desc(document.publishedAt)

      const rows = await ctx.db
        .select({
          id: document.id,
          title: document.title,
          subject: document.subject,
          gradeLevel: document.gradeLevel,
          description: document.publicDescription,
          sourceType: document.sourceType,
          saveCount: document.saveCount,
          viewCount: document.viewCount,
          publishedAt: document.publishedAt,
          authorId: document.userId,
          authorUsername: userTable.username,
          authorName: userTable.name,
          authorImage: userTable.image,
          // Aggregate ratings — left join so unrated materials still appear
          avgStars: sql<number>`coalesce(avg(${materialRating.stars}), 0)::float`,
          ratingCount: sql<number>`count(${materialRating.id})::int`,
        })
        .from(document)
        .innerJoin(userTable, eq(document.userId, userTable.id))
        .leftJoin(
          materialRating,
          eq(materialRating.documentId, document.id),
        )
        .where(and(...conditions))
        .groupBy(
          document.id,
          userTable.username,
          userTable.name,
          userTable.image,
        )
        .orderBy(orderBy)
        .limit(limit)

      return rows
    }),

  /** Get a public material's metadata + content. Used on /explore/[id]. */
  getPublicMeta: publicProcedure
    .input(z.object({ documentId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const doc = await ctx.db
        .select({
          id: document.id,
          title: document.title,
          subject: document.subject,
          gradeLevel: document.gradeLevel,
          description: document.publicDescription,
          sourceType: document.sourceType,
          saveCount: document.saveCount,
          viewCount: document.viewCount,
          publishedAt: document.publishedAt,
          authorId: document.userId,
          authorUsername: userTable.username,
          authorName: userTable.name,
          authorImage: userTable.image,
        })
        .from(document)
        .innerJoin(userTable, eq(document.userId, userTable.id))
        .where(
          and(
            eq(document.id, input.documentId),
            eq(document.isPublic, 1),
          ),
        )
        .limit(1)

      if (doc.length === 0) return null

      // Increment view count (fire-and-forget feel)
      void ctx.db
        .update(document)
        .set({ viewCount: sql`${document.viewCount} + 1` })
        .where(eq(document.id, input.documentId))
        .catch(() => {})

      // Get flashcard and summary preview counts
      const [flashCount, hasSummary] = await Promise.all([
        ctx.db
          .select({ c: sql<number>`count(*)::int` })
          .from(flashcard)
          .where(eq(flashcard.documentId, input.documentId)),
        ctx.db
          .select({ id: summary.id })
          .from(summary)
          .where(eq(summary.documentId, input.documentId))
          .limit(1),
      ])

      return {
        ...doc[0]!,
        flashcardCount: flashCount[0]?.c ?? 0,
        hasSummary: hasSummary.length > 0,
      }
    }),

  /**
   * Save a public material to your own javon.
   *
   * Creates a *copy* of the document (so user has independent SM-2 progress,
   * notes, etc.) AND copies the flashcards and summary across.
   *
   * Returns the new local copy's documentId.
   */
  save: protectedProcedure
    .input(z.object({ documentId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      // Get source document
      const original = await ctx.db.query.document.findFirst({
        where: and(
          eq(document.id, input.documentId),
          eq(document.isPublic, 1),
        ),
      })
      if (!original) throw new TRPCError({ code: 'NOT_FOUND' })

      // Don't save your own material — pointless
      if (original.userId === ctx.user.id) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: "O'zingiznikini saqlay olmaysiz",
        })
      }

      // Check if already saved
      const existing = await ctx.db.query.documentSave.findFirst({
        where: and(
          eq(documentSave.userId, ctx.user.id),
          eq(documentSave.originalDocumentId, input.documentId),
        ),
      })
      if (existing) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'Ushbu material javoningizda mavjud',
        })
      }

      // Create a copy in user's javon (NOT public by default)
      const [copy] = await ctx.db
        .insert(document)
        .values({
          userId: ctx.user.id,
          title: original.title,
          sourceType: original.sourceType,
          r2Key: original.r2Key, // shared R2 object — references original
          sourceUrl: original.sourceUrl,
          sizeBytes: original.sizeBytes,
          rawText: original.rawText,
          metadata: original.metadata,
          status: 'ready',
          isPublic: 0, // local copy is private
        })
        .returning({ id: document.id })

      if (!copy) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR' })

      // Copy flashcards (fresh SM-2 state — user starts from scratch)
      const sourceCards = await ctx.db.query.flashcard.findMany({
        where: eq(flashcard.documentId, input.documentId),
        columns: { front: true, back: true, difficulty: true },
      })
      if (sourceCards.length > 0) {
        await ctx.db.insert(flashcard).values(
          sourceCards.map((c) => ({
            userId: ctx.user.id,
            documentId: copy.id,
            front: c.front,
            back: c.back,
            difficulty: c.difficulty,
            // SM-2 defaults — fresh card
            interval: 0,
            easeFactor: '2.5',
            repetitions: 0,
            dueAt: new Date(),
          })),
        )
      }

      // Copy summary (single copy)
      const sourceSummary = await ctx.db.query.summary.findFirst({
        where: eq(summary.documentId, input.documentId),
      })
      if (sourceSummary) {
        await ctx.db.insert(summary).values({
          userId: ctx.user.id,
          documentId: copy.id,
          title: sourceSummary.title,
          keyPoints: sourceSummary.keyPoints,
          tldr: sourceSummary.tldr,
        })
      }

      // Track the save relationship
      await ctx.db.insert(documentSave).values({
        userId: ctx.user.id,
        originalDocumentId: input.documentId,
        copyDocumentId: copy.id,
      })

      // Bump original's saveCount
      await ctx.db
        .update(document)
        .set({ saveCount: sql`${document.saveCount} + 1` })
        .where(eq(document.id, input.documentId))

      return {
        copyDocumentId: copy.id,
        cardsCount: sourceCards.length,
        hasSummary: !!sourceSummary,
      }
    }),

  /** List of subjects with material counts — for sidebar filter. */
  subjectStats: publicProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        subject: document.subject,
        count: sql<number>`count(*)::int`,
      })
      .from(document)
      .where(and(eq(document.isPublic, 1), isNotNull(document.subject)))
      .groupBy(document.subject)

    return rows
  }),
})
