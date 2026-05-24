/**
 * Follow router — asymmetric follow relationships.
 *
 * Endpoints:
 *   - follow({ username }) — start following someone
 *   - unfollow({ username }) — stop following
 *   - getFollowStatus({ username }) — am I following this user?
 *   - listFollowers({ username }) — who follows this user?
 *   - listFollowing({ username }) — who does this user follow?
 *   - getFeed() — chronological activity from people I follow
 */

import { z } from 'zod'
import { and, desc, eq, inArray, sql } from '@ilmmate/db'
import {
  userFollow,
  activityEvent,
  user as userTable,
} from '@ilmmate/db/schema'
import {
  router,
  protectedProcedure,
  publicProcedure,
} from '../trpc'
import { TRPCError } from '@trpc/server'

export const followRouter = router({
  /** Follow a user by username. */
  follow: protectedProcedure
    .input(z.object({ username: z.string().min(3).max(20) }))
    .mutation(async ({ ctx, input }) => {
      // Find target user
      const target = await ctx.db.query.user.findFirst({
        where: eq(userTable.username, input.username),
        columns: { id: true },
      })
      if (!target) throw new TRPCError({ code: 'NOT_FOUND' })

      // Can't follow yourself
      if (target.id === ctx.user.id) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: "O'zingizni kuzata olmaysiz",
        })
      }

      // Check if already following
      const existing = await ctx.db.query.userFollow.findFirst({
        where: and(
          eq(userFollow.followerId, ctx.user.id),
          eq(userFollow.followeeId, target.id),
        ),
      })
      if (existing) {
        // Idempotent — just return success
        return { success: true, alreadyFollowing: true }
      }

      await ctx.db.insert(userFollow).values({
        followerId: ctx.user.id,
        followeeId: target.id,
      })

      // In-app notification to the followee (best-effort).
      void import('../notifications')
        .then(async (m) => {
          const me = await ctx.db.query.user.findFirst({
            where: eq(userTable.id, ctx.user.id),
            columns: { username: true, name: true },
          })
          await m.notifyFollowInApp(
            ctx.db,
            target.id,
            me?.username ?? me?.name ?? 'Kimdir',
          )
        })
        .catch((err) => console.error('[notifyFollowInApp]', err))

      return { success: true, alreadyFollowing: false }
    }),

  /** Unfollow a user. */
  unfollow: protectedProcedure
    .input(z.object({ username: z.string().min(3).max(20) }))
    .mutation(async ({ ctx, input }) => {
      const target = await ctx.db.query.user.findFirst({
        where: eq(userTable.username, input.username),
        columns: { id: true },
      })
      if (!target) throw new TRPCError({ code: 'NOT_FOUND' })

      await ctx.db
        .delete(userFollow)
        .where(
          and(
            eq(userFollow.followerId, ctx.user.id),
            eq(userFollow.followeeId, target.id),
          ),
        )

      return { success: true }
    }),

  /**
   * Get follow status + counts for a user.
   * Used on public profile pages to show follower count and "Follow" button.
   */
  getStatus: publicProcedure
    .input(z.object({ username: z.string().min(3).max(20) }))
    .query(async ({ ctx, input }) => {
      const target = await ctx.db.query.user.findFirst({
        where: eq(userTable.username, input.username),
        columns: { id: true },
      })
      if (!target) return null

      // Counts
      const [followersRow, followingRow] = await Promise.all([
        ctx.db
          .select({ c: sql<number>`count(*)::int` })
          .from(userFollow)
          .where(eq(userFollow.followeeId, target.id)),
        ctx.db
          .select({ c: sql<number>`count(*)::int` })
          .from(userFollow)
          .where(eq(userFollow.followerId, target.id)),
      ])

      // Am I following them? Only meaningful if logged in
      let amFollowing = false
      if (ctx.user) {
        const me = await ctx.db.query.userFollow.findFirst({
          where: and(
            eq(userFollow.followerId, ctx.user.id),
            eq(userFollow.followeeId, target.id),
          ),
        })
        amFollowing = !!me
      }

      return {
        followersCount: followersRow[0]?.c ?? 0,
        followingCount: followingRow[0]?.c ?? 0,
        amFollowing,
        isSelf: ctx.user?.id === target.id,
      }
    }),

  /** List who follows this user (paginated, public). */
  listFollowers: publicProcedure
    .input(
      z.object({
        username: z.string().min(3).max(20),
        limit: z.number().int().min(1).max(100).default(50),
      }),
    )
    .query(async ({ ctx, input }) => {
      const target = await ctx.db.query.user.findFirst({
        where: eq(userTable.username, input.username),
        columns: { id: true },
      })
      if (!target) return []

      const rows = await ctx.db
        .select({
          username: userTable.username,
          name: userTable.name,
          image: userTable.image,
          followedAt: userFollow.createdAt,
        })
        .from(userFollow)
        .innerJoin(userTable, eq(userFollow.followerId, userTable.id))
        .where(eq(userFollow.followeeId, target.id))
        .orderBy(desc(userFollow.createdAt))
        .limit(input.limit)

      return rows
    }),

  /** List who this user follows. */
  listFollowing: publicProcedure
    .input(
      z.object({
        username: z.string().min(3).max(20),
        limit: z.number().int().min(1).max(100).default(50),
      }),
    )
    .query(async ({ ctx, input }) => {
      const target = await ctx.db.query.user.findFirst({
        where: eq(userTable.username, input.username),
        columns: { id: true },
      })
      if (!target) return []

      const rows = await ctx.db
        .select({
          username: userTable.username,
          name: userTable.name,
          image: userTable.image,
          followedAt: userFollow.createdAt,
        })
        .from(userFollow)
        .innerJoin(userTable, eq(userFollow.followeeId, userTable.id))
        .where(eq(userFollow.followerId, target.id))
        .orderBy(desc(userFollow.createdAt))
        .limit(input.limit)

      return rows
    }),

  /**
   * Activity feed — recent events from people I follow.
   * Chronological, max 50 most recent.
   */
  getFeed: protectedProcedure
    .input(
      z.object({
        limit: z.number().int().min(1).max(100).default(50),
      }).optional(),
    )
    .query(async ({ ctx, input }) => {
      // Get list of who I follow
      const following = await ctx.db
        .select({ id: userFollow.followeeId })
        .from(userFollow)
        .where(eq(userFollow.followerId, ctx.user.id))

      if (following.length === 0) {
        return { events: [], followingCount: 0 }
      }

      const ids = following.map((f) => f.id)

      const events = await ctx.db
        .select({
          id: activityEvent.id,
          userId: activityEvent.userId,
          kind: activityEvent.kind,
          payload: activityEvent.payload,
          createdAt: activityEvent.createdAt,
          username: userTable.username,
          name: userTable.name,
          image: userTable.image,
        })
        .from(activityEvent)
        .innerJoin(userTable, eq(activityEvent.userId, userTable.id))
        .where(inArray(activityEvent.userId, ids))
        .orderBy(desc(activityEvent.createdAt))
        .limit(input?.limit ?? 50)

      return {
        events,
        followingCount: ids.length,
      }
    }),
})
