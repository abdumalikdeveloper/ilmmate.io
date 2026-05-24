/**
 * Quiz router.
 *
 * Endpoints:
 *   - generate(documentId) — call AI to make 10 MCQ from material; saves quiz + questions
 *   - get(quizId) — fetch quiz + questions (without correctAnswer leaking to client)
 *   - submit(quizId, answers) — grade the attempt, return score + per-question feedback
 *   - listForDocument(documentId) — quiz history for a material
 *   - getAttempt(attemptId) — retrieve a past attempt with full breakdown
 *
 * Security: every endpoint scopes by ctx.user.id. correctAnswer is stripped
 * from `get` so the user can't inspect network traffic and cheat.
 */

import { z } from 'zod'
import { TRPCError } from '@trpc/server'
import { and, eq, desc, sql } from '@ilmmate/db'
import { document, quiz, quizQuestion, quizAttempt, mistake } from '@ilmmate/db/schema'
import { generateQuiz } from '@ilmmate/ai'
import { router, protectedProcedure } from '../trpc'
import { trackActivity } from '../activity'
import { awardNur, quizScoreToReason } from '../nur'
import { checkAndUnlockBadges } from '../badges'

export const quizRouter = router({
  /**
   * Generate a new quiz from a document via AI.
   * Costs 1 AI call. We don't dedupe — user might want a fresh set of questions.
   */
  generate: protectedProcedure
    .input(z.object({ documentId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      // Verify ownership + ready status + grab source text
      const doc = await ctx.db.query.document.findFirst({
        where: and(
          eq(document.id, input.documentId),
          eq(document.userId, ctx.user.id),
        ),
        columns: {
          id: true,
          title: true,
          rawText: true,
          status: true,
        },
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

      // Call Gemini
      let generated
      try {
        generated = await generateQuiz({
          documentTitle: doc.title,
          sourceText: doc.rawText,
        })
      } catch (err) {
        console.error('[generateQuiz] AI error:', err)
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message:
            err instanceof Error
              ? err.message
              : 'Test yaratib bo\'lmadi. Yana urinib ko\'ring.',
        })
      }

      // Save in a single transaction
      const result = await ctx.db.transaction(async (tx) => {
        const [insertedQuiz] = await tx
          .insert(quiz)
          .values({
            userId: ctx.user.id,
            documentId: doc.id,
            title: generated.quiz.title,
          })
          .returning({ id: quiz.id })

        if (!insertedQuiz) {
          throw new Error('quiz insert returned no row')
        }

        await tx.insert(quizQuestion).values(
          generated.quiz.questions.map((q, idx) => ({
            quizId: insertedQuiz.id,
            prompt: q.prompt,
            questionType: 'mcq',
            options: { options: q.options, difficulty: q.difficulty },
            correctAnswer: { correctIndex: q.correctIndex },
            explanation: q.explanation,
            sortOrder: idx,
          })),
        )

        return insertedQuiz
      })

      return {
        quizId: result.id,
        questionCount: generated.quiz.questions.length,
      }
    }),

  /**
   * Fetch quiz + questions for taking. correctAnswer stripped.
   */
  get: protectedProcedure
    .input(z.object({ quizId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const q = await ctx.db.query.quiz.findFirst({
        where: and(eq(quiz.id, input.quizId), eq(quiz.userId, ctx.user.id)),
        columns: { id: true, title: true, documentId: true, createdAt: true },
      })
      if (!q) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Test topilmadi.' })
      }

      const questions = await ctx.db.query.quizQuestion.findMany({
        where: eq(quizQuestion.quizId, q.id),
        orderBy: [quizQuestion.sortOrder],
        columns: {
          id: true,
          prompt: true,
          options: true,
          sortOrder: true,
        },
      })

      return {
        quiz: q,
        questions: questions.map((qq) => {
          const opts = qq.options as { options?: string[]; difficulty?: string } | null
          return {
            id: qq.id,
            prompt: qq.prompt,
            options: opts?.options ?? [],
            difficulty: opts?.difficulty ?? 'medium',
          }
        }),
      }
    }),

  /**
   * Submit answers. Returns score + per-question correctness + explanations.
   *
   * Input: answers[] indexed by question.id (string → selected option index)
   */
  submit: protectedProcedure
    .input(
      z.object({
        quizId: z.string().uuid(),
        answers: z.record(z.string().uuid(), z.number().int().min(0).max(3)),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Verify ownership
      const q = await ctx.db.query.quiz.findFirst({
        where: and(eq(quiz.id, input.quizId), eq(quiz.userId, ctx.user.id)),
        columns: { id: true },
      })
      if (!q) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Test topilmadi.' })
      }

      const questions = await ctx.db.query.quizQuestion.findMany({
        where: eq(quizQuestion.quizId, q.id),
        orderBy: [quizQuestion.sortOrder],
      })

      // Grade
      let correct = 0
      const breakdown = questions.map((qq) => {
        const ca = qq.correctAnswer as { correctIndex: number } | null
        const opts = qq.options as { options?: string[]; difficulty?: string } | null
        const userAnswer = input.answers[qq.id]
        const correctIndex = ca?.correctIndex ?? -1
        const isCorrect = typeof userAnswer === 'number' && userAnswer === correctIndex
        if (isCorrect) correct += 1
        return {
          questionId: qq.id,
          prompt: qq.prompt,
          options: opts?.options ?? [],
          userAnswer: typeof userAnswer === 'number' ? userAnswer : null,
          correctIndex,
          isCorrect,
          explanation: qq.explanation ?? '',
        }
      })

      const scorePct = questions.length > 0 ? (correct / questions.length) * 100 : 0

      // Save attempt
      const [insertedAttempt] = await ctx.db
        .insert(quizAttempt)
        .values({
          userId: ctx.user.id,
          quizId: q.id,
          answersJson: input.answers,
          scorePct,
        })
        .returning({ id: quizAttempt.id })

      // Track activity (fire-and-forget)
      void trackActivity(ctx.db, ctx.user.id, 'quizzesTaken').catch((err) => {
        console.error('[trackActivity:quiz] error:', err)
      })

      // Save mistakes (wrong answers) to mistake notebook (fire-and-forget)
      const wrongAnswers = breakdown.filter((b) => !b.isCorrect && b.userAnswer !== null)
      if (wrongAnswers.length > 0) {
        void Promise.all(
          wrongAnswers.map((b) =>
            ctx.db.insert(mistake).values({
              userId: ctx.user.id,
              documentId: q.documentId,
              source: 'quiz',
              question: b.prompt,
              userAnswer:
                typeof b.userAnswer === 'number' && b.options[b.userAnswer]
                  ? b.options[b.userAnswer]
                  : null,
              correctAnswer: b.options[b.correctIndex] ?? '?',
              explanation: b.explanation,
            }),
          ),
        ).catch((err) => {
          console.error('[mistake save] error:', err)
        })
      }

      // Check badges synchronously to return newly unlocked ones for toast
      let newBadges: Awaited<ReturnType<typeof checkAndUnlockBadges>> = []
      try {
        newBadges = await checkAndUnlockBadges(ctx.db, ctx.user.id)
      } catch (err) {
        console.error('[checkAndUnlockBadges:quiz] error:', err)
      }

      // Award Nur — but only if user hasn't done 5+ quizzes today (spam guard)
      const startOfToday = new Date()
      startOfToday.setHours(0, 0, 0, 0)
      const quizzesToday = await ctx.db
        .select({ value: sql<number>`count(*)::int` })
        .from(quizAttempt)
        .where(
          and(
            eq(quizAttempt.userId, ctx.user.id),
            sql`${quizAttempt.createdAt} >= ${startOfToday}`,
          ),
        )
      const quizzesTodayCount = quizzesToday[0]?.value ?? 0

      let nurAwarded = 0
      let leveledUp = false
      let newLevelInfo: { name: string; tagline: string; color: string; glow: boolean } | null = null

      // quizzesTodayCount includes the one we just inserted, so >5 means already had 5 before this
      if (quizzesTodayCount <= 5) {
        const result = await awardNur(ctx.db, {
          userId: ctx.user.id,
          reason: quizScoreToReason(Math.round(scorePct)),
          refType: 'quiz_attempt',
          refId: insertedAttempt?.id,
        })
        nurAwarded = result.awarded
        leveledUp = result.leveledUp
        if (result.leveledUp) {
          newLevelInfo = {
            name: result.level.name,
            tagline: result.level.tagline,
            color: result.level.color,
            glow: result.level.glow,
          }
        }
      }

      return {
        attemptId: insertedAttempt?.id,
        score: {
          correct,
          total: questions.length,
          percent: Math.round(scorePct),
        },
        breakdown,
        nur: {
          awarded: nurAwarded,
          leveledUp,
          newLevel: newLevelInfo,
        },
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
   * List quizzes for a document — used in material detail for history.
   */
  listForDocument: protectedProcedure
    .input(z.object({ documentId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.query.quiz.findMany({
        where: and(
          eq(quiz.documentId, input.documentId),
          eq(quiz.userId, ctx.user.id),
        ),
        orderBy: [desc(quiz.createdAt)],
        columns: { id: true, title: true, createdAt: true },
      })
    }),

  /**
   * List all quiz attempts by the current user, with document title joined.
   * Used by the /quiz/history page.
   */
  listMyAttempts: protectedProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        id: quizAttempt.id,
        quizId: quizAttempt.quizId,
        scorePct: quizAttempt.scorePct,
        correctCount: quizAttempt.correctCount,
        totalCount: quizAttempt.totalCount,
        createdAt: quizAttempt.createdAt,
        quizTitle: quiz.title,
        documentId: quiz.documentId,
      })
      .from(quizAttempt)
      .innerJoin(quiz, eq(quizAttempt.quizId, quiz.id))
      .where(eq(quizAttempt.userId, ctx.user.id))
      .orderBy(desc(quizAttempt.createdAt))
      .limit(100)

    return rows
  }),

  /**
   * Fetch a specific attempt + its breakdown for review.
   */
  getAttempt: protectedProcedure
    .input(z.object({ attemptId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const attempt = await ctx.db.query.quizAttempt.findFirst({
        where: and(
          eq(quizAttempt.id, input.attemptId),
          eq(quizAttempt.userId, ctx.user.id),
        ),
      })
      if (!attempt) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Test natijasi topilmadi.',
        })
      }

      const questions = await ctx.db.query.quizQuestion.findMany({
        where: eq(quizQuestion.quizId, attempt.quizId),
        orderBy: [quizQuestion.sortOrder],
      })

      const answers = attempt.answersJson as Record<string, number>

      const breakdown = questions.map((qq) => {
        const ca = qq.correctAnswer as { correctIndex: number } | null
        const opts = qq.options as { options?: string[] } | null
        const userAnswer = answers[qq.id]
        const correctIndex = ca?.correctIndex ?? -1
        return {
          questionId: qq.id,
          prompt: qq.prompt,
          options: opts?.options ?? [],
          userAnswer: typeof userAnswer === 'number' ? userAnswer : null,
          correctIndex,
          isCorrect:
            typeof userAnswer === 'number' && userAnswer === correctIndex,
          explanation: qq.explanation ?? '',
        }
      })

      return {
        attempt: {
          id: attempt.id,
          quizId: attempt.quizId,
          scorePct: attempt.scorePct,
          createdAt: attempt.createdAt,
        },
        breakdown,
      }
    }),
})
