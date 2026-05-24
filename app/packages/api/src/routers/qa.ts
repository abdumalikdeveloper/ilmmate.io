/**
 * Q&A router — material questions and answers.
 *
 * Mechanics:
 *   - Anyone (logged in) can ask a question on a public material
 *   - Anyone can answer
 *   - Upvotes / downvotes determine sort
 *   - Question author can "accept" the best answer
 *   - 3-day editing window (Phase 11)
 *
 * Endpoints:
 *   - askQuestion({ documentId, body })
 *   - listQuestions({ documentId })            — public
 *   - getQuestion({ questionId })              — public, includes answers
 *   - deleteQuestion({ questionId })           — author only
 *   - answer({ questionId, body })
 *   - deleteAnswer({ answerId })
 *   - acceptAnswer({ questionId, answerId })   — question author only
 *   - vote({ targetType, targetId, value })    — toggles
 *   - myVotes({ documentId })                  — which targets I voted on
 */

import { z } from 'zod'
import { and, desc, eq, inArray, isNull, sql } from '@ilmmate/db'
import {
  document,
  materialAnswer,
  materialQuestion,
  qaVote,
  user as userTable,
} from '@ilmmate/db/schema'
import { router, protectedProcedure, publicProcedure } from '../trpc'
import { TRPCError } from '@trpc/server'

const TARGET = z.enum(['question', 'answer'])

export const qaRouter = router({
  /** Ask a new question on a public material. */
  askQuestion: protectedProcedure
    .input(
      z.object({
        documentId: z.string().uuid(),
        body: z.string().min(10).max(2000),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Verify document is public
      const doc = await ctx.db.query.document.findFirst({
        where: and(
          eq(document.id, input.documentId),
          eq(document.isPublic, 1),
        ),
        columns: { id: true },
      })
      if (!doc) throw new TRPCError({ code: 'NOT_FOUND' })

      const [row] = await ctx.db
        .insert(materialQuestion)
        .values({
          documentId: input.documentId,
          userId: ctx.user.id,
          body: input.body.trim(),
        })
        .returning({ id: materialQuestion.id })

      return { id: row!.id }
    }),

  /** List all questions for a material (public). */
  listQuestions: publicProcedure
    .input(z.object({ documentId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db
        .select({
          id: materialQuestion.id,
          body: materialQuestion.body,
          answerCount: materialQuestion.answerCount,
          voteCount: materialQuestion.voteCount,
          acceptedAnswerId: materialQuestion.acceptedAnswerId,
          createdAt: materialQuestion.createdAt,
          userId: materialQuestion.userId,
          username: userTable.username,
          name: userTable.name,
          image: userTable.image,
        })
        .from(materialQuestion)
        .innerJoin(userTable, eq(materialQuestion.userId, userTable.id))
        .where(
          and(
            eq(materialQuestion.documentId, input.documentId),
            isNull(materialQuestion.deletedAt),
          ),
        )
        .orderBy(desc(materialQuestion.voteCount), desc(materialQuestion.createdAt))
        .limit(50)

      return rows
    }),

  /** Get one question with all its answers (public). */
  getQuestion: publicProcedure
    .input(z.object({ questionId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const q = await ctx.db
        .select({
          id: materialQuestion.id,
          documentId: materialQuestion.documentId,
          body: materialQuestion.body,
          voteCount: materialQuestion.voteCount,
          acceptedAnswerId: materialQuestion.acceptedAnswerId,
          createdAt: materialQuestion.createdAt,
          userId: materialQuestion.userId,
          username: userTable.username,
          name: userTable.name,
          image: userTable.image,
        })
        .from(materialQuestion)
        .innerJoin(userTable, eq(materialQuestion.userId, userTable.id))
        .where(
          and(
            eq(materialQuestion.id, input.questionId),
            isNull(materialQuestion.deletedAt),
          ),
        )
        .limit(1)

      if (q.length === 0) return null

      const answers = await ctx.db
        .select({
          id: materialAnswer.id,
          body: materialAnswer.body,
          voteCount: materialAnswer.voteCount,
          createdAt: materialAnswer.createdAt,
          userId: materialAnswer.userId,
          username: userTable.username,
          name: userTable.name,
          image: userTable.image,
        })
        .from(materialAnswer)
        .innerJoin(userTable, eq(materialAnswer.userId, userTable.id))
        .where(
          and(
            eq(materialAnswer.questionId, input.questionId),
            isNull(materialAnswer.deletedAt),
          ),
        )
        .orderBy(desc(materialAnswer.voteCount), desc(materialAnswer.createdAt))

      return {
        question: q[0]!,
        answers,
      }
    }),

  deleteQuestion: protectedProcedure
    .input(z.object({ questionId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const q = await ctx.db.query.materialQuestion.findFirst({
        where: and(
          eq(materialQuestion.id, input.questionId),
          eq(materialQuestion.userId, ctx.user.id),
        ),
        columns: { id: true },
      })
      if (!q) throw new TRPCError({ code: 'NOT_FOUND' })

      // Soft delete — preserve thread, hide content
      await ctx.db
        .update(materialQuestion)
        .set({ deletedAt: new Date() })
        .where(eq(materialQuestion.id, input.questionId))

      return { success: true }
    }),

  /** Answer an existing question. */
  answer: protectedProcedure
    .input(
      z.object({
        questionId: z.string().uuid(),
        body: z.string().min(5).max(3000),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const q = await ctx.db.query.materialQuestion.findFirst({
        where: and(
          eq(materialQuestion.id, input.questionId),
          isNull(materialQuestion.deletedAt),
        ),
        columns: { id: true, userId: true, documentId: true },
      })
      if (!q) throw new TRPCError({ code: 'NOT_FOUND' })

      const [row] = await ctx.db
        .insert(materialAnswer)
        .values({
          questionId: input.questionId,
          userId: ctx.user.id,
          body: input.body.trim(),
        })
        .returning({ id: materialAnswer.id })

      // Bump answer count on question
      await ctx.db
        .update(materialQuestion)
        .set({ answerCount: sql`${materialQuestion.answerCount} + 1` })
        .where(eq(materialQuestion.id, input.questionId))

      // Notify the question author (unless they answered their own question).
      if (q.userId && q.userId !== ctx.user.id) {
        void import('../notifications')
          .then(async (m) => {
            const me = await ctx.db.query.user.findFirst({
              where: eq(userTable.id, ctx.user.id),
              columns: { username: true, name: true },
            })
            await m.notifyQaAnswerInApp(
              ctx.db,
              q.userId!,
              me?.username ?? me?.name ?? 'Kimdir',
              q.documentId,
            )
          })
          .catch((err) => console.error('[notifyQaAnswerInApp]', err))
      }

      return { id: row!.id }
    }),

  deleteAnswer: protectedProcedure
    .input(z.object({ answerId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const a = await ctx.db.query.materialAnswer.findFirst({
        where: and(
          eq(materialAnswer.id, input.answerId),
          eq(materialAnswer.userId, ctx.user.id),
        ),
        columns: { id: true, questionId: true },
      })
      if (!a) throw new TRPCError({ code: 'NOT_FOUND' })

      await ctx.db
        .update(materialAnswer)
        .set({ deletedAt: new Date() })
        .where(eq(materialAnswer.id, input.answerId))

      await ctx.db
        .update(materialQuestion)
        .set({ answerCount: sql`greatest(${materialQuestion.answerCount} - 1, 0)` })
        .where(eq(materialQuestion.id, a.questionId))

      return { success: true }
    }),

  /** Mark a specific answer as accepted (question author only). */
  acceptAnswer: protectedProcedure
    .input(
      z.object({
        questionId: z.string().uuid(),
        answerId: z.string().uuid().nullable(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const q = await ctx.db.query.materialQuestion.findFirst({
        where: and(
          eq(materialQuestion.id, input.questionId),
          eq(materialQuestion.userId, ctx.user.id),
        ),
        columns: { id: true },
      })
      if (!q) throw new TRPCError({ code: 'FORBIDDEN' })

      // If answerId provided, verify it belongs to this question
      if (input.answerId) {
        const a = await ctx.db.query.materialAnswer.findFirst({
          where: and(
            eq(materialAnswer.id, input.answerId),
            eq(materialAnswer.questionId, input.questionId),
          ),
          columns: { id: true },
        })
        if (!a) throw new TRPCError({ code: 'NOT_FOUND' })
      }

      await ctx.db
        .update(materialQuestion)
        .set({ acceptedAnswerId: input.answerId })
        .where(eq(materialQuestion.id, input.questionId))

      return { success: true }
    }),

  /**
   * Vote on a question or answer.
   * Toggles: same value again clears the vote; different value replaces.
   */
  vote: protectedProcedure
    .input(
      z.object({
        targetType: TARGET,
        targetId: z.string().uuid(),
        value: z.union([z.literal(1), z.literal(-1)]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Don't allow voting on your own content
      const ownerCheck =
        input.targetType === 'question'
          ? await ctx.db.query.materialQuestion.findFirst({
              where: eq(materialQuestion.id, input.targetId),
              columns: { userId: true },
            })
          : await ctx.db.query.materialAnswer.findFirst({
              where: eq(materialAnswer.id, input.targetId),
              columns: { userId: true },
            })
      if (!ownerCheck) throw new TRPCError({ code: 'NOT_FOUND' })
      if (ownerCheck.userId === ctx.user.id) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: "O'zingiznikiga ovoz bera olmaysiz",
        })
      }

      const existing = await ctx.db.query.qaVote.findFirst({
        where: and(
          eq(qaVote.userId, ctx.user.id),
          eq(qaVote.targetType, input.targetType),
          eq(qaVote.targetId, input.targetId),
        ),
      })

      let delta = 0

      if (existing) {
        if (existing.value === input.value) {
          // Toggle off
          await ctx.db.delete(qaVote).where(eq(qaVote.id, existing.id))
          delta = -input.value
        } else {
          // Switch direction (e.g. -1 → 1 means +2)
          await ctx.db
            .update(qaVote)
            .set({ value: input.value })
            .where(eq(qaVote.id, existing.id))
          delta = input.value - existing.value
        }
      } else {
        await ctx.db.insert(qaVote).values({
          userId: ctx.user.id,
          targetType: input.targetType,
          targetId: input.targetId,
          value: input.value,
        })
        delta = input.value
      }

      // Apply delta to target's voteCount
      if (delta !== 0) {
        if (input.targetType === 'question') {
          await ctx.db
            .update(materialQuestion)
            .set({ voteCount: sql`${materialQuestion.voteCount} + ${delta}` })
            .where(eq(materialQuestion.id, input.targetId))
        } else {
          await ctx.db
            .update(materialAnswer)
            .set({ voteCount: sql`${materialAnswer.voteCount} + ${delta}` })
            .where(eq(materialAnswer.id, input.targetId))
        }
      }

      return { delta }
    }),

  /**
   * Which questions/answers in this document have I voted on?
   * Returns map of targetId → value.
   */
  myVotes: protectedProcedure
    .input(z.object({ documentId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      // Get all question IDs for this document
      const questions = await ctx.db
        .select({ id: materialQuestion.id })
        .from(materialQuestion)
        .where(eq(materialQuestion.documentId, input.documentId))

      const qIds = questions.map((q) => q.id)
      if (qIds.length === 0) return { question: {}, answer: {} }

      const answers = await ctx.db
        .select({ id: materialAnswer.id })
        .from(materialAnswer)
        .where(inArray(materialAnswer.questionId, qIds))

      const aIds = answers.map((a) => a.id)

      const allTargets = [...qIds, ...aIds]
      if (allTargets.length === 0) return { question: {}, answer: {} }

      const votes = await ctx.db
        .select({
          targetType: qaVote.targetType,
          targetId: qaVote.targetId,
          value: qaVote.value,
        })
        .from(qaVote)
        .where(
          and(
            eq(qaVote.userId, ctx.user.id),
            inArray(qaVote.targetId, allTargets),
          ),
        )

      const map: { question: Record<string, number>; answer: Record<string, number> } = {
        question: {},
        answer: {},
      }
      for (const v of votes) {
        if (v.targetType === 'question') {
          map.question[v.targetId] = v.value
        } else {
          map.answer[v.targetId] = v.value
        }
      }
      return map
    }),
})
