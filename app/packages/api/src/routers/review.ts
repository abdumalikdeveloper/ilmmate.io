/**
 * Review router — flashcard study sessions.
 *
 * Endpoints:
 *   - getDueCards: fetch cards that are due now (or overdue)
 *   - submitReview: grade a card, update SM-2 state, advance dueAt
 *   - getStats: counts of total/due/mastered cards
 *
 * "Mastered" definition: interval >= 21 days. After ~3 weeks of successful
 * recalls a card is considered well-learned (Anki convention).
 */

import { z } from 'zod'
import { TRPCError } from '@trpc/server'
import { and, count, eq, gte, isNull, lte, sql } from '@ilmmate/db'
import { flashcard, user as userTable } from '@ilmmate/db/schema'
import { router, protectedProcedure } from '../trpc'
import { scheduleNext, type ReviewGrade } from '../sm2'
import { trackActivity } from '../activity'
import { awardNur, reviewGradeToReason, checkStreakMilestones } from '../nur'
import { checkAndUnlockBadges } from '../badges'
import { checkAndQualifyReferral } from '../referral'
import { recordActivity } from '../activity-feed'

const gradeSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
])

export const reviewRouter = router({
  /**
   * Get cards that are due for review right now.
   * Limit to 20 by default to avoid overwhelming the user.
   *
   * `documentId` optional — if passed, only that document's cards.
   */
  getDueCards: protectedProcedure
    .input(
      z.object({
        documentId: z.string().uuid().optional(),
        limit: z.number().int().min(1).max(50).default(20),
      }),
    )
    .query(async ({ ctx, input }) => {
      const now = new Date()
      const whereClause = input.documentId
        ? and(
            eq(flashcard.userId, ctx.user.id),
            eq(flashcard.documentId, input.documentId),
            isNull(flashcard.deletedAt),
            lte(flashcard.dueAt, now),
          )
        : and(
            eq(flashcard.userId, ctx.user.id),
            isNull(flashcard.deletedAt),
            lte(flashcard.dueAt, now),
          )

      return ctx.db.query.flashcard.findMany({
        where: whereClause,
        limit: input.limit,
        columns: {
          id: true,
          front: true,
          back: true,
          difficulty: true,
          ease: true,
          interval: true,
          repetitions: true,
          dueAt: true,
        },
        // Show overdue cards first
        orderBy: [flashcard.dueAt],
      })
    }),

  /**
   * Submit a review grade for a card. Returns the new scheduling state
   * so the client can display "next review in X days" feedback.
   */
  submitReview: protectedProcedure
    .input(
      z.object({
        cardId: z.string().uuid(),
        grade: gradeSchema,
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Fetch current state + verify ownership
      const card = await ctx.db.query.flashcard.findFirst({
        where: and(
          eq(flashcard.id, input.cardId),
          eq(flashcard.userId, ctx.user.id),
          isNull(flashcard.deletedAt),
        ),
        columns: {
          id: true,
          ease: true,
          interval: true,
          repetitions: true,
        },
      })

      if (!card) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Flashkarta topilmadi.',
        })
      }

      // Compute next state
      const next = scheduleNext(
        {
          ease: card.ease,
          interval: card.interval,
          repetitions: card.repetitions,
        },
        input.grade as ReviewGrade,
      )

      const now = new Date()
      const dueAt = new Date(now.getTime() + next.dueInMs)

      await ctx.db
        .update(flashcard)
        .set({
          ease: next.ease,
          interval: next.interval,
          repetitions: next.repetitions,
          dueAt,
          lastReviewedAt: now,
        })
        .where(eq(flashcard.id, input.cardId))

      // Track activity (fire-and-forget — don't block response on stats)
      void trackActivity(ctx.db, ctx.user.id, 'cardsReviewed').catch((err) => {
        console.error('[trackActivity:review] error:', err)
      })

      // Check badges synchronously (we want to return any newly unlocked
      // ones so the client can show a toast). This is cheap — most badges
      // are already unlocked and skipped via early return.
      let newBadges: Awaited<ReturnType<typeof checkAndUnlockBadges>> = []
      try {
        newBadges = await checkAndUnlockBadges(ctx.db, ctx.user.id)
      } catch (err) {
        console.error('[checkAndUnlockBadges:review] error:', err)
      }

      // Record badge unlock activity for the feed (fire-and-forget)
      for (const badge of newBadges) {
        void recordActivity(ctx.db, ctx.user.id, 'badge_unlock', {
          badgeId: badge.id,
          name: badge.name,
          icon: badge.icon,
          tier: badge.tier,
        }).catch((err) => console.error('[activity:badge_unlock]', err))
      }

      // Referral check stays fire-and-forget (only matters for inviter, not this user)
      void checkAndQualifyReferral(ctx.db, ctx.user.id).catch((err) => {
        console.error('[checkAndQualifyReferral:review] error:', err)
      })

      // Award Nur (per-card, per-day; capped at daily limit)
      const nurResult = await awardNur(ctx.db, {
        userId: ctx.user.id,
        reason: reviewGradeToReason(input.grade as ReviewGrade),
        refType: 'flashcard',
        refId: input.cardId,
      })

      // If this is the user's first activity of the day, check streak milestones
      // (trackActivity bumps the streak; we check after that)
      let milestoneAwards = [] as Awaited<
        ReturnType<typeof checkStreakMilestones>
      >
      try {
        const u = await ctx.db.query.user.findFirst({
          where: eq(userTable.id, ctx.user.id),
          columns: { currentStreak: true },
        })
        if (u?.currentStreak) {
          milestoneAwards = await checkStreakMilestones(
            ctx.db,
            ctx.user.id,
            u.currentStreak,
          )

          // Record streak milestone activity for feed
          for (const milestone of milestoneAwards) {
            if (milestone.awarded > 0) {
              void recordActivity(
                ctx.db,
                ctx.user.id,
                'streak_milestone',
                {
                  days: u.currentStreak,
                  levelName: milestone.levelName,
                },
              ).catch((err) =>
                console.error('[activity:streak]', err),
              )
            }
          }
        }
      } catch (err) {
        console.error('[checkStreakMilestones] error:', err)
      }

      // Record level up activity for feed
      if (nurResult.leveledUp) {
        void recordActivity(ctx.db, ctx.user.id, 'level_up', {
          level: nurResult.level.name,
          color: nurResult.level.color,
        }).catch((err) => console.error('[activity:level_up]', err))
      }

      return {
        ease: next.ease,
        interval: next.interval,
        repetitions: next.repetitions,
        dueAt: dueAt.toISOString(),
        nur: {
          awarded: nurResult.awarded,
          leveledUp: nurResult.leveledUp,
          newLevel: nurResult.leveledUp
            ? {
                name: nurResult.level.name,
                tagline: nurResult.level.tagline,
                color: nurResult.level.color,
                glow: nurResult.level.glow,
              }
            : null,
          milestones: milestoneAwards
            .filter((m) => m.awarded > 0)
            .map((m) => ({
              awarded: m.awarded,
              levelName: m.level.name,
            })),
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

  /** Aggregate stats for the dashboard. */
  getStats: protectedProcedure.query(async ({ ctx }) => {
    const now = new Date()
    // Start of today in user's local time. We use server-side midnight here —
    // close enough for stats. Real timezone handling is Phase 8 polish.
    const startOfToday = new Date(now)
    startOfToday.setHours(0, 0, 0, 0)

    const [totalRow, dueRow, masteredRow, reviewedTodayRow, newCardsRow] = await Promise.all([
      // Total cards
      ctx.db
        .select({ value: count() })
        .from(flashcard)
        .where(
          and(eq(flashcard.userId, ctx.user.id), isNull(flashcard.deletedAt)),
        ),
      // Due cards (overdue or due now)
      ctx.db
        .select({ value: count() })
        .from(flashcard)
        .where(
          and(
            eq(flashcard.userId, ctx.user.id),
            isNull(flashcard.deletedAt),
            lte(flashcard.dueAt, now),
          ),
        ),
      // Mastered cards (interval >= 21 days)
      ctx.db
        .select({ value: count() })
        .from(flashcard)
        .where(
          and(
            eq(flashcard.userId, ctx.user.id),
            isNull(flashcard.deletedAt),
            sql`${flashcard.interval} >= 21`,
          ),
        ),
      // Reviewed today — cards whose last_reviewed_at falls in today
      ctx.db
        .select({ value: count() })
        .from(flashcard)
        .where(
          and(
            eq(flashcard.userId, ctx.user.id),
            isNull(flashcard.deletedAt),
            gte(flashcard.lastReviewedAt, startOfToday),
          ),
        ),
      // New cards (never reviewed yet)
      ctx.db
        .select({ value: count() })
        .from(flashcard)
        .where(
          and(
            eq(flashcard.userId, ctx.user.id),
            isNull(flashcard.deletedAt),
            isNull(flashcard.lastReviewedAt),
          ),
        ),
    ])

    return {
      total: totalRow[0]?.value ?? 0,
      due: dueRow[0]?.value ?? 0,
      mastered: masteredRow[0]?.value ?? 0,
      reviewedToday: reviewedTodayRow[0]?.value ?? 0,
      newCards: newCardsRow[0]?.value ?? 0,
    }
  }),

  /**
   * Quick Practice — return a random sample of N cards from the user's collection.
   * Doesn't affect SM-2 scheduling. Used for "5-minute warmup" sessions.
   */
  quickPractice: protectedProcedure
    .input(z.object({ count: z.number().int().min(5).max(30).default(10) }))
    .query(async ({ ctx, input }) => {
      // Random sample using SQL ORDER BY random() — fine for small datasets
      const cards = await ctx.db
        .select({
          id: flashcard.id,
          front: flashcard.front,
          back: flashcard.back,
        })
        .from(flashcard)
        .where(
          and(
            eq(flashcard.userId, ctx.user.id),
            isNull(flashcard.deletedAt),
          ),
        )
        .orderBy(sql`random()`)
        .limit(input.count)

      return cards
    }),
})
