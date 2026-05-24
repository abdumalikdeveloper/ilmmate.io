/**
 * VARK router — questionnaire and scoring.
 *
 * Workflow:
 *   1. Client calls getQuestions() to fetch all 20 questions in order
 *   2. User answers (multi-select per question)
 *   3. Client calls submitAttempt() with the answer map
 *   4. Server scores V/A/R/K, persists attempt, and (if official)
 *      updates user.learningStyleJson
 */

import { z } from 'zod'
import { eq, asc } from '@ilmmate/db'
import { varkQuestion, varkAttempt, user as userTable } from '@ilmmate/db/schema'
import { router, publicProcedure, protectedProcedure } from '../trpc'
import { awardNur } from '../nur'
import { checkAndUnlockBadges } from '../badges'

const answerMapSchema = z.record(
  z.string().regex(/^\d+$/), // question id (stringified int)
  z.array(z.string().min(1).max(8)), // option ids
)

export const varkRouter = router({
  /** All 20 questions ordered by sortOrder. Anonymous-friendly. */
  getQuestions: publicProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.query.varkQuestion.findMany({
      orderBy: (q) => asc(q.sortOrder),
    })
    return rows
  }),

  /** Score and persist an attempt. Updates user's learning style if authenticated. */
  submitAttempt: publicProcedure
    .input(
      z.object({
        answers: answerMapSchema,
        // For authenticated users — mark this attempt as their "official" style
        isOfficial: z.boolean().default(true),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const questions = await ctx.db.query.varkQuestion.findMany()
      const questionMap = new Map(questions.map((q) => [String(q.id), q]))

      // ─── Score V/A/R/K ───
      const scores = { V: 0, A: 0, R: 0, K: 0 }

      for (const [questionId, optionIds] of Object.entries(input.answers)) {
        const question = questionMap.get(questionId)
        if (!question) continue // ignore unknown question ids

        for (const optionId of optionIds) {
          const option = question.options?.find((o) => o.id === optionId)
          if (option) scores[option.category]++
        }
      }

      // ─── Dominant style ───
      const entries = Object.entries(scores) as Array<['V' | 'A' | 'R' | 'K', number]>
      const maxScore = Math.max(...entries.map(([, v]) => v))
      const tied = entries.filter(([, v]) => v === maxScore).map(([k]) => k)
      const dominant: 'V' | 'A' | 'R' | 'K' | 'multimodal' =
        tied.length > 1 ? 'multimodal' : tied[0]

      const result = {
        v: scores.V,
        a: scores.A,
        r: scores.R,
        k: scores.K,
        dominant,
        tied: tied.length > 1 ? tied : [],
      }

      // ─── Persist attempt ───
      const userId = ctx.session?.user.id ?? null
      const [inserted] = await ctx.db
        .insert(varkAttempt)
        .values({
          userId,
          answersJson: input.answers,
          resultJson: result,
          isOfficial: input.isOfficial ? 1 : 0,
        })
        .returning({ id: varkAttempt.id })

      // ─── If authenticated + official, update user.learningStyleJson ───
      let nurAwarded = 0
      let leveledUp = false
      let newBadges: Awaited<ReturnType<typeof checkAndUnlockBadges>> = []
      if (userId && input.isOfficial) {
        await ctx.db
          .update(userTable)
          .set({
            learningStyleJson: {
              v: result.v,
              a: result.a,
              r: result.r,
              k: result.k,
              dominant: result.dominant,
              completedAt: new Date().toISOString(),
            },
            updatedAt: new Date(),
          })
          .where(eq(userTable.id, userId))

        // One-time bonus: +100 Nur for completing VARK
        const nurResult = await awardNur(ctx.db, {
          userId,
          reason: 'milestone_vark',
        })
        nurAwarded = nurResult.awarded
        leveledUp = nurResult.leveledUp

        // Check badges synchronously (Bilim qidiruvchi will unlock)
        try {
          newBadges = await checkAndUnlockBadges(ctx.db, userId)
        } catch (err) {
          console.error('[checkAndUnlockBadges:vark] error:', err)
        }
      }

      return {
        attemptId: inserted.id,
        result,
        nur: { awarded: nurAwarded, leveledUp },
        newBadges: newBadges.map((b) => ({
          id: b.id,
          name: b.name,
          description: b.description,
          icon: b.icon,
          tier: b.tier,
        })),
      }
    }),

  /** Fetch the user's latest official VARK result, if any. */
  getMyResult: protectedProcedure.query(async ({ ctx }) => {
    const row = await ctx.db.query.user.findFirst({
      where: eq(userTable.id, ctx.user.id),
      columns: { learningStyleJson: true },
    })
    return row?.learningStyleJson ?? null
  }),

  /**
   * Mark onboarding as "seen" without taking the VARK quiz.
   *
   * Writes a sentinel into learningStyleJson so the post-login resolver
   * stops funneling the user back into onboarding. The dashboard treats
   * a `skipped` sentinel as "no VARK result" for display purposes (it
   * still shows the optional "discover your style" card), but the routing
   * layer sees it as "onboarded".
   */
  skipOnboarding: protectedProcedure.mutation(async ({ ctx }) => {
    // Only set the sentinel if nothing is there yet — never overwrite a
    // real VARK result.
    const row = await ctx.db.query.user.findFirst({
      where: eq(userTable.id, ctx.user.id),
      columns: { learningStyleJson: true },
    })
    if (row?.learningStyleJson == null) {
      await ctx.db
        .update(userTable)
        .set({ learningStyleJson: { skipped: true } })
        .where(eq(userTable.id, ctx.user.id))
    }
    return { ok: true }
  }),
})
