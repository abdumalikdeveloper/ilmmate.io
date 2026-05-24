/**
 * Social router — badges, leaderboard, referrals.
 *
 * Read-only endpoints + referral code management. Most awards/unlocks happen
 * automatically via the relevant action routers (review, quiz, etc.) and
 * fire-and-forget badge checks.
 */

import { z } from 'zod'
import { and, desc, eq, sql, isNotNull } from '@ilmmate/db'
import {
  document,
  materialRating,
  userBadge,
  user as userTable,
} from '@ilmmate/db/schema'
import { router, protectedProcedure, publicProcedure } from '../trpc'
import { BADGES, type BadgeDef } from '../badges'
import { getLevelFor } from '../nur-levels'
import {
  getWeeklyLeaderboard,
  getAllTimeLeaderboard,
} from '../leaderboard'
import {
  getOrCreateReferralCode,
  getReferralStats,
  registerReferralOnSignup,
} from '../referral'

export const socialRouter = router({
  // ─── Badges ──────────────────────────────────────────────

  /**
   * Get all 10 badge definitions + which ones the user has unlocked.
   * Used for the badge wall on the profile page.
   */
  getBadges: protectedProcedure.query(async ({ ctx }) => {
    const unlocked = await ctx.db
      .select({
        badgeId: userBadge.badgeId,
        unlockedAt: userBadge.unlockedAt,
      })
      .from(userBadge)
      .where(eq(userBadge.userId, ctx.user.id))
      .orderBy(desc(userBadge.unlockedAt))

    const unlockedMap = new Map(unlocked.map((u) => [u.badgeId, u.unlockedAt]))

    return BADGES.map((b: BadgeDef) => ({
      id: b.id,
      name: b.name,
      description: b.description,
      icon: b.icon,
      tier: b.tier,
      sortOrder: b.sortOrder,
      unlocked: unlockedMap.has(b.id),
      unlockedAt: unlockedMap.get(b.id) ?? null,
    })).sort((a, b) => a.sortOrder - b.sortOrder)
  }),

  // ─── Leaderboard ─────────────────────────────────────────

  /**
   * Leaderboard — weekly or all-time.
   * Returns top 50 + the user's own position if they're not in the top.
   */
  getLeaderboard: protectedProcedure
    .input(
      z.object({
        period: z.enum(['weekly', 'all_time']).default('weekly'),
      }),
    )
    .query(async ({ ctx, input }) => {
      if (input.period === 'weekly') {
        return getWeeklyLeaderboard(ctx.db, ctx.user.id, 50)
      } else {
        return getAllTimeLeaderboard(ctx.db, ctx.user.id, 50)
      }
    }),

  // ─── Referrals ───────────────────────────────────────────

  /**
   * Get the user's referral code (creates one if it doesn't exist).
   * Returns the code + share URL + stats.
   */
  getReferralCode: protectedProcedure.query(async ({ ctx }) => {
    const code = await getOrCreateReferralCode(ctx.db, ctx.user.id)
    const stats = await getReferralStats(ctx.db, ctx.user.id)

    // App URL — referral leads directly to signup
    const appOrigin =
      process.env.NEXT_PUBLIC_APP_URL || 'https://app.ilmmate.io'
    const shareUrl = `${appOrigin}/signup?ref=${code}`

    return {
      code,
      shareUrl,
      stats,
    }
  }),

  /**
   * Called by the signup page after a new user signs up with a ?ref= code.
   * Registers the referral as pending. Safe to call always — silently
   * returns false if no referral applies.
   */
  applyReferralCode: protectedProcedure
    .input(z.object({ code: z.string().min(4).max(12) }))
    .mutation(async ({ ctx, input }) => {
      const registered = await registerReferralOnSignup(
        ctx.db,
        input.code,
        ctx.user.id,
      )
      return { registered }
    }),

  // ─── Public profile ──────────────────────────────────────

  /**
   * Public view of a user's profile by username.
   * Returns ONLY non-sensitive fields:
   *   - username, name, image, createdAt
   *   - level (name + color + glow, NOT lifetime balance)
   *   - currentStreak
   *   - unlocked badges
   *
   * Hides: email, nurBalance (numeric), VARK details, all personal info.
   * Anyone (even unauthenticated) can call this.
   */
  getPublicProfile: publicProcedure
    .input(z.object({ username: z.string().min(3).max(20) }))
    .query(async ({ ctx, input }) => {
      const u = await ctx.db.query.user.findFirst({
        where: eq(userTable.username, input.username),
        columns: {
          id: true,
          username: true,
          name: true,
          image: true,
          createdAt: true,
          nurBalance: true,
          currentStreak: true,
          longestStreak: true,
        },
      })
      if (!u) return null

      const level = getLevelFor(u.nurBalance)

      // Unlocked badges
      const badges = await ctx.db
        .select({
          badgeId: userBadge.badgeId,
          unlockedAt: userBadge.unlockedAt,
        })
        .from(userBadge)
        .where(eq(userBadge.userId, u.id))
        .orderBy(desc(userBadge.unlockedAt))

      const badgesEnriched = badges
        .map((b) => {
          const def = BADGES.find((d) => d.id === b.badgeId)
          if (!def) return null
          return {
            id: def.id,
            name: def.name,
            description: def.description,
            icon: def.icon,
            tier: def.tier,
            unlockedAt: b.unlockedAt,
          }
        })
        .filter((b): b is NonNullable<typeof b> => b !== null)

      return {
        username: u.username,
        name: u.name,
        image: u.image,
        memberSince: u.createdAt,
        level: {
          name: level.name,
          color: level.color,
          glow: level.glow,
          index: level.index,
        },
        currentStreak: u.currentStreak,
        longestStreak: u.longestStreak,
        badges: badgesEnriched,
        totalBadges: BADGES.length,
      }
    }),

  /**
   * Top contributors — users who shared the most useful public materials.
   *
   * Score formula:
   *   score = sum(save_count * 5 + view_count * 1) +
   *           sum(avg_stars * rating_count * 3)
   *
   * Aggregated per user across all their public, non-deleted materials.
   */
  getTopContributors: publicProcedure
    .input(
      z
        .object({
          limit: z.number().int().min(1).max(50).default(30),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      const limit = input?.limit ?? 30

      // Subquery: rating stats per document
      const rows = await ctx.db
        .select({
          userId: userTable.id,
          username: userTable.username,
          name: userTable.name,
          image: userTable.image,
          materialCount: sql<number>`count(distinct ${document.id})::int`,
          totalSaves: sql<number>`coalesce(sum(${document.saveCount}), 0)::int`,
          totalViews: sql<number>`coalesce(sum(${document.viewCount}), 0)::int`,
          avgRating: sql<number>`coalesce(avg(${materialRating.stars}), 0)::float`,
          ratingCount: sql<number>`count(${materialRating.id})::int`,
          score: sql<number>`(
            coalesce(sum(${document.saveCount}), 0) * 5 +
            coalesce(sum(${document.viewCount}), 0) * 1 +
            coalesce(avg(${materialRating.stars}), 0) *
              count(${materialRating.id}) * 3
          )::int`,
        })
        .from(document)
        .innerJoin(userTable, eq(document.userId, userTable.id))
        .leftJoin(
          materialRating,
          eq(materialRating.documentId, document.id),
        )
        .where(
          and(
            eq(document.isPublic, 1),
            isNotNull(document.publishedAt),
          ),
        )
        .groupBy(
          userTable.id,
          userTable.username,
          userTable.name,
          userTable.image,
        )
        .orderBy(sql`(
          coalesce(sum(${document.saveCount}), 0) * 5 +
          coalesce(sum(${document.viewCount}), 0) * 1 +
          coalesce(avg(${materialRating.stars}), 0) *
            count(${materialRating.id}) * 3
        ) desc`)
        .limit(limit)

      return rows
    }),
})
