/**
 * Document router — upload, library management, AI generation.
 *
 * Phase 4 Block A: upload + storage
 * Phase 4 Block B: text extraction (added in confirmUpload + processDocument)
 * Phase 4 Block C: flashcard + summary generation
 *
 * Status flow:
 *   queued     → just created, no R2 object yet
 *   processing → text extraction running
 *   ready      → text extracted, AI features can run
 *   failed     → extraction failed (user can retry)
 */

import { z } from 'zod'
import { TRPCError } from '@trpc/server'
import { and, desc, eq, isNull } from '@ilmmate/db'
import { document, flashcard, summary } from '@ilmmate/db/schema'
import {
  generateObjectKey,
  createUploadUrl,
  createDownloadUrl,
  deleteObject,
  ALLOWED_FILE_TYPES,
  type AllowedMimeType,
} from '@ilmmate/storage'
import { extractFromR2, ExtractionError } from '@ilmmate/processing'
import { generateFlashcards, generateSummary, extractTextFromImage, transcribeAudio } from '@ilmmate/ai'
import { router, protectedProcedure } from '../trpc'
import { trackActivity } from '../activity'
import { checkAndUnlockBadges } from '../badges'
import { checkAndQualifyReferral } from '../referral'

// ─── Input schemas ───

const createUploadIntentSchema = z.object({
  filename: z.string().min(1).max(255),
  mimeType: z.enum(Object.keys(ALLOWED_FILE_TYPES) as [AllowedMimeType, ...AllowedMimeType[]]),
  sizeBytes: z.number().int().positive(),
  title: z.string().min(1).max(200),
})

const createTextDocumentSchema = z.object({
  title: z.string().min(1).max(200),
  rawText: z.string().min(20).max(500_000),
})

export const documentRouter = router({
  // ─── Upload ───────────────────────────────────────────────

  /**
   * Step 1 of upload: create DB row + return presigned URL.
   */
  createUploadIntent: protectedProcedure
    .input(createUploadIntentSchema)
    .mutation(async ({ ctx, input }) => {
      const typeInfo = ALLOWED_FILE_TYPES[input.mimeType]
      const maxBytes = typeInfo.maxSizeMb * 1024 * 1024
      if (input.sizeBytes > maxBytes) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Fayl hajmi ${typeInfo.maxSizeMb} MB dan oshmasin.`,
        })
      }

      const key = generateObjectKey(ctx.user.id, input.filename)

      const [doc] = await ctx.db
        .insert(document)
        .values({
          userId: ctx.user.id,
          title: input.title,
          sourceType: typeInfo.ext,
          r2Key: key,
          sizeBytes: input.sizeBytes,
          status: 'queued',
        })
        .returning({ id: document.id })

      if (!doc) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Hujjat yaratilmadi.',
        })
      }

      const uploadUrl = await createUploadUrl({
        key,
        contentType: input.mimeType,
      })

      return {
        documentId: doc.id,
        uploadUrl,
        key,
      }
    }),

  /**
   * Step 2 of upload: confirm and trigger text extraction.
   *
   * Extraction runs synchronously inside this call — typically 1-5 seconds
   * for normal-sized PDFs/DOCX. Status moves queued → processing → ready.
   * For very large files this could time out; in that case we'd move to a
   * background queue, but for MVP this is fine.
   */
  confirmUpload: protectedProcedure
    .input(z.object({ documentId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const doc = await ctx.db.query.document.findFirst({
        where: and(
          eq(document.id, input.documentId),
          eq(document.userId, ctx.user.id),
        ),
      })

      if (!doc) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Hujjat topilmadi.',
        })
      }

      // Mark as processing
      await ctx.db
        .update(document)
        .set({ status: 'processing', updatedAt: new Date() })
        .where(eq(document.id, input.documentId))

      // Extract text from R2 object
      try {
        if (!doc.r2Key) {
          throw new ExtractionError("R2 key topilmadi")
        }
        const sourceType = doc.sourceType as
          | 'pdf'
          | 'docx'
          | 'pptx'
          | 'png'
          | 'jpg'
          | 'webp'
          | 'mp3'
          | 'wav'
          | 'm4a'
          | 'ogg'
          | 'weba'

        let result: { text: string; pageCount?: number; wordCount?: number }

        if (
          sourceType === 'pdf' ||
          sourceType === 'docx' ||
          sourceType === 'pptx'
        ) {
          result = await extractFromR2({ key: doc.r2Key, sourceType })
        } else if (
          sourceType === 'png' ||
          sourceType === 'jpg' ||
          sourceType === 'webp'
        ) {
          // Image — use Gemini Vision OCR
          const { fetchObject } = await import('@ilmmate/storage')
          const buffer = await fetchObject(doc.r2Key)
          const mime =
            sourceType === 'png'
              ? 'image/png'
              : sourceType === 'webp'
                ? 'image/webp'
                : 'image/jpeg'
          result = await extractTextFromImage(buffer, mime as any)
        } else if (
          sourceType === 'mp3' ||
          sourceType === 'wav' ||
          sourceType === 'm4a' ||
          sourceType === 'ogg' ||
          sourceType === 'weba'
        ) {
          // Audio — transcribe with Gemini
          const { fetchObject } = await import('@ilmmate/storage')
          const buffer = await fetchObject(doc.r2Key)
          const audioMime =
            sourceType === 'mp3'
              ? 'audio/mpeg'
              : sourceType === 'wav'
                ? 'audio/wav'
                : sourceType === 'm4a'
                  ? 'audio/mp4'
                  : sourceType === 'ogg'
                    ? 'audio/ogg'
                    : 'audio/webm'
          result = await transcribeAudio(buffer, audioMime as any)
        } else {
          throw new ExtractionError(
            `Qo'llab-quvvatlanmagan format: ${sourceType}`,
          )
        }

        await ctx.db
          .update(document)
          .set({
            status: 'ready',
            rawText: result.text,
            metadata: {
              pageCount: result.pageCount ?? 1,
              approxTokens: Math.ceil(result.text.length / 4),
            },
            updatedAt: new Date(),
          })
          .where(eq(document.id, input.documentId))

        // Track — fire and forget
        void trackActivity(ctx.db, ctx.user.id, 'materialsAdded').catch((err) => {
          console.error('[trackActivity:confirmUpload] error:', err)
        })

        // Check badges synchronously to return newly unlocked ones
        let newBadges: Awaited<ReturnType<typeof checkAndUnlockBadges>> = []
        try {
          newBadges = await checkAndUnlockBadges(ctx.db, ctx.user.id)
        } catch (err) {
          console.error('[checkAndUnlockBadges:confirmUpload] error:', err)
        }
        // Referral fire-and-forget
        void checkAndQualifyReferral(ctx.db, ctx.user.id).catch((err) => {
          console.error('[checkAndQualifyReferral:confirmUpload] error:', err)
        })

        return {
          success: true,
          status: 'ready' as const,
          newBadges: newBadges.map((b) => ({
            id: b.id,
            name: b.name,
            description: b.description,
            icon: b.icon,
            tier: b.tier,
          })),
        }
      } catch (err) {
        const message =
          err instanceof ExtractionError
            ? err.message
            : "Matn ajratib bo'lmadi. Yana urinib ko'ring."

        await ctx.db
          .update(document)
          .set({
            status: 'failed',
            metadata: { error: message },
            updatedAt: new Date(),
          })
          .where(eq(document.id, input.documentId))

        throw new TRPCError({
          code: 'UNPROCESSABLE_CONTENT',
          message,
        })
      }
    }),

  /** Create a document from pasted text. */
  createFromText: protectedProcedure
    .input(createTextDocumentSchema)
    .mutation(async ({ ctx, input }) => {
      const [doc] = await ctx.db
        .insert(document)
        .values({
          userId: ctx.user.id,
          title: input.title,
          sourceType: 'text',
          rawText: input.rawText,
          sizeBytes: Buffer.byteLength(input.rawText, 'utf-8'),
          status: 'ready',
        })
        .returning({ id: document.id })

      if (!doc) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Hujjat yaratilmadi.',
        })
      }

      // Track — fire and forget
      void trackActivity(ctx.db, ctx.user.id, 'materialsAdded').catch((err) => {
        console.error('[trackActivity:createFromText] error:', err)
      })

      // Check badges synchronously
      let newBadges: Awaited<ReturnType<typeof checkAndUnlockBadges>> = []
      try {
        newBadges = await checkAndUnlockBadges(ctx.db, ctx.user.id)
      } catch (err) {
        console.error('[checkAndUnlockBadges:createFromText] error:', err)
      }
      // Referral fire-and-forget
      void checkAndQualifyReferral(ctx.db, ctx.user.id).catch((err) => {
        console.error('[checkAndQualifyReferral:createFromText] error:', err)
      })

      return {
        documentId: doc.id,
        newBadges: newBadges.map((b) => ({
          id: b.id,
          name: b.name,
          description: b.description,
          icon: b.icon,
          tier: b.tier,
        })),
      }
    }),

  /**
   * Create a document from a YouTube video.
   * Fetches transcript, stores text as if it were a regular material.
   */
  createFromYoutube: protectedProcedure
    .input(
      z.object({
        url: z.string().min(5).max(500),
        title: z.string().min(1).max(200).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Lazy import — keeps cold start light
      const { extractFromYoutube } = await import('@ilmmate/processing')

      let transcript: Awaited<ReturnType<typeof extractFromYoutube>>
      try {
        transcript = await extractFromYoutube(input.url)
      } catch (err) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message:
            err instanceof Error
              ? err.message
              : 'YouTube videodan transkript olib bo\'lmadi',
        })
      }

      const title =
        input.title?.trim() ||
        transcript.title ||
        `YouTube video · ${transcript.videoId}`

      const [doc] = await ctx.db
        .insert(document)
        .values({
          userId: ctx.user.id,
          title,
          sourceType: 'youtube',
          sourceUrl: input.url,
          rawText: transcript.text,
          sizeBytes: Buffer.byteLength(transcript.text, 'utf-8'),
          status: 'ready',
          metadata: {
            videoId: transcript.videoId,
            wordCount: transcript.wordCount,
          },
        })
        .returning({ id: document.id })

      if (!doc) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Hujjat yaratilmadi.',
        })
      }

      void trackActivity(ctx.db, ctx.user.id, 'materialsAdded').catch((err) => {
        console.error('[trackActivity:createFromYoutube] error:', err)
      })

      let newBadges: Awaited<ReturnType<typeof checkAndUnlockBadges>> = []
      try {
        newBadges = await checkAndUnlockBadges(ctx.db, ctx.user.id)
      } catch (err) {
        console.error('[checkAndUnlockBadges:createFromYoutube] error:', err)
      }
      void checkAndQualifyReferral(ctx.db, ctx.user.id).catch((err) => {
        console.error('[checkAndQualifyReferral:createFromYoutube] error:', err)
      })

      return {
        documentId: doc.id,
        newBadges: newBadges.map((b) => ({
          id: b.id,
          name: b.name,
          description: b.description,
          icon: b.icon,
          tier: b.tier,
        })),
      }
    }),

  // ─── Reads ────────────────────────────────────────────────

  list: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.query.document.findMany({
      where: and(
        eq(document.userId, ctx.user.id),
        isNull(document.deletedAt),
      ),
      orderBy: [desc(document.createdAt)],
      columns: {
        id: true,
        title: true,
        sourceType: true,
        sizeBytes: true,
        status: true,
        createdAt: true,
      },
    })
  }),

  get: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const doc = await ctx.db.query.document.findFirst({
        where: and(
          eq(document.id, input.id),
          eq(document.userId, ctx.user.id),
          isNull(document.deletedAt),
        ),
      })

      if (!doc) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Hujjat topilmadi.',
        })
      }

      const downloadUrl = doc.r2Key ? await createDownloadUrl(doc.r2Key) : null

      return {
        ...doc,
        downloadUrl,
      }
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const doc = await ctx.db.query.document.findFirst({
        where: and(
          eq(document.id, input.id),
          eq(document.userId, ctx.user.id),
        ),
        columns: { id: true, r2Key: true },
      })

      if (!doc) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Hujjat topilmadi.',
        })
      }

      await ctx.db
        .update(document)
        .set({ deletedAt: new Date() })
        .where(eq(document.id, input.id))

      if (doc.r2Key) {
        try {
          await deleteObject(doc.r2Key)
        } catch (err) {
          console.error('[document.delete] R2 delete failed:', err)
        }
      }

      return { success: true }
    }),

  // ─── AI generation ────────────────────────────────────────

  /**
   * Generate flashcards for a document. Replaces any existing flashcards
   * for the same document — call this when the user wants to regenerate.
   */
  generateFlashcards: protectedProcedure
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
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Hujjat topilmadi.',
        })
      }
      if (doc.status !== 'ready' || !doc.rawText) {
        throw new TRPCError({
          code: 'UNPROCESSABLE_CONTENT',
          message: "Hujjat hali tayyor emas yoki matn topilmadi.",
        })
      }

      // Call Gemini
      let result: Awaited<ReturnType<typeof generateFlashcards>>
      try {
        result = await generateFlashcards({
          sourceText: doc.rawText,
          documentTitle: doc.title,
          count: 12,
        })
      } catch (err) {
        console.error('[generateFlashcards] AI error:', err)
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: "Flashkartalar yaratib bo'lmadi. Yana urinib ko'ring.",
        })
      }

      // Replace existing flashcards for this document
      await ctx.db
        .update(flashcard)
        .set({ deletedAt: new Date() })
        .where(
          and(
            eq(flashcard.documentId, input.documentId),
            isNull(flashcard.deletedAt),
          ),
        )

      // Insert new flashcards
      const inserted = await ctx.db
        .insert(flashcard)
        .values(
          result.cards.map((card) => ({
            userId: ctx.user.id,
            documentId: input.documentId,
            front: card.front,
            back: card.back,
            difficulty: card.difficulty,
          })),
        )
        .returning({ id: flashcard.id })

      return {
        count: inserted.length,
        tokensUsed: result.usage.input + result.usage.output,
      }
    }),

  /** Get flashcards for a document. */
  getFlashcards: protectedProcedure
    .input(z.object({ documentId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.query.flashcard.findMany({
        where: and(
          eq(flashcard.documentId, input.documentId),
          eq(flashcard.userId, ctx.user.id),
          isNull(flashcard.deletedAt),
        ),
        columns: {
          id: true,
          front: true,
          back: true,
          difficulty: true,
        },
        orderBy: [desc(flashcard.createdAt)],
      })
    }),

  /** Generate (or regenerate) a summary for a document. */
  generateSummary: protectedProcedure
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
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Hujjat topilmadi.',
        })
      }
      if (doc.status !== 'ready' || !doc.rawText) {
        throw new TRPCError({
          code: 'UNPROCESSABLE_CONTENT',
          message: "Hujjat hali tayyor emas yoki matn topilmadi.",
        })
      }

      let result: Awaited<ReturnType<typeof generateSummary>>
      try {
        result = await generateSummary({
          sourceText: doc.rawText,
          documentTitle: doc.title,
        })
      } catch (err) {
        console.error('[generateSummary] AI error:', err)
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: "Xulosa yaratib bo'lmadi. Yana urinib ko'ring.",
        })
      }

      // Replace existing summary (one per document)
      await ctx.db.delete(summary).where(eq(summary.documentId, input.documentId))

      const [inserted] = await ctx.db
        .insert(summary)
        .values({
          userId: ctx.user.id,
          documentId: input.documentId,
          title: result.summary.title,
          keyPoints: result.summary.keyPoints,
          tldr: result.summary.tldr,
          tokensUsed: result.usage.input + result.usage.output,
        })
        .returning({ id: summary.id })

      return {
        summaryId: inserted?.id,
        tokensUsed: result.usage.input + result.usage.output,
      }
    }),

  /** Get the summary for a document, if any. */
  getSummary: protectedProcedure
    .input(z.object({ documentId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const row = await ctx.db.query.summary.findFirst({
        where: and(
          eq(summary.documentId, input.documentId),
          eq(summary.userId, ctx.user.id),
        ),
        columns: {
          id: true,
          title: true,
          keyPoints: true,
          tldr: true,
          createdAt: true,
        },
      })
      return row ?? null
    }),
})
