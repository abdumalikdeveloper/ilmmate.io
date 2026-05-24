/**
 * Status router — "now studying" real-time presence.
 *
 * Endpoints:
 *   - heartbeat({ activity, subject?, durationMin? }) — keep my status alive
 *   - clear() — explicitly end my session
 *   - getByUsername({ username }) — public, what is this user doing right now
 *   - getActiveCount() — public, how many users are studying right now
 *   - listActiveFollowing() — protected, who I follow that's currently active
 *
 * Default heartbeat extends session by 30 minutes from now. Clients should
 * call heartbeat every few minutes during a focus session.
 */

import { z } from 'zod'
import { and, eq, gt, inArray, sql } from '@ilmmate/db'
import {
  studySession,
  userFollow,
  user as userTable,
} from '@ilmmate/db/schema'
import { router, protectedProcedure, publicProcedure } from '../trpc'

const ACTIVITY = z.enum(['pomodoro', 'review', 'quiz', 'reading'])

const HEARTBEAT_MINUTES_DEFAULT = 30

export const statusRouter = router({
  /**
   * Set or refresh my "now studying" presence.
   * Idempotent — uses UPSERT semantics.
   */
  heartbeat: protectedProcedure
    .input(
      z.object({
        activity: ACTIVITY,
        subject: z.string().max(64).optional(),
        durationMin: z.number().int().min(1).max(180).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const minutes = input.durationMin ?? HEARTBEAT_MINUTES_DEFAULT
      const expiresAt = new Date(Date.now() + minutes * 60_000)

      const existing = await ctx.db.query.studySession.findFirst({
        where: eq(studySession.userId, ctx.user.id),
      })

      if (existing) {
        // Update — keep startedAt if same activity, reset if changed
        const startedAt =
          existing.activity === input.activity
            ? existing.startedAt
            : new Date()
        await ctx.db
          .update(studySession)
          .set({
            activity: input.activity,
            subject: input.subject?.trim() || null,
            startedAt,
            expiresAt,
          })
          .where(eq(studySession.userId, ctx.user.id))
      } else {
        await ctx.db.insert(studySession).values({
          userId: ctx.user.id,
          activity: input.activity,
          subject: input.subject?.trim() || null,
          expiresAt,
        })
      }

      return { success: true, expiresAt }
    }),

  /** Explicitly end my session. */
  clear: protectedProcedure.mutation(async ({ ctx }) => {
    await ctx.db
      .delete(studySession)
      .where(eq(studySession.userId, ctx.user.id))
    return { success: true }
  }),

  /**
   * Public — what is this user doing right now?
   * Returns null if no active session or expired.
   */
  getByUsername: publicProcedure
    .input(z.object({ username: z.string().min(3).max(20) }))
    .query(async ({ ctx, input }) => {
      const target = await ctx.db.query.user.findFirst({
        where: eq(userTable.username, input.username),
        columns: { id: true },
      })
      if (!target) return null

      const session = await ctx.db.query.studySession.findFirst({
        where: and(
          eq(studySession.userId, target.id),
          gt(studySession.expiresAt, new Date()),
        ),
      })
      if (!session) return null

      return {
        activity: session.activity,
        subject: session.subject,
        startedAt: session.startedAt,
        expiresAt: session.expiresAt,
      }
    }),

  /** Public — how many users are currently active? */
  getActiveCount: publicProcedure.query(async ({ ctx }) => {
    const [row] = await ctx.db
      .select({ c: sql<number>`count(*)::int` })
      .from(studySession)
      .where(gt(studySession.expiresAt, new Date()))
    return row?.c ?? 0
  }),

  /** Who I follow that's currently active. */
  listActiveFollowing: protectedProcedure.query(async ({ ctx }) => {
    // Get who I follow
    const following = await ctx.db
      .select({ id: userFollow.followeeId })
      .from(userFollow)
      .where(eq(userFollow.followerId, ctx.user.id))

    if (following.length === 0) return []

    const ids = following.map((f) => f.id)

    const rows = await ctx.db
      .select({
        userId: studySession.userId,
        activity: studySession.activity,
        subject: studySession.subject,
        startedAt: studySession.startedAt,
        username: userTable.username,
        name: userTable.name,
        image: userTable.image,
      })
      .from(studySession)
      .innerJoin(userTable, eq(studySession.userId, userTable.id))
      .where(
        and(
          inArray(studySession.userId, ids),
          gt(studySession.expiresAt, new Date()),
        ),
      )

    return rows
  }),
})
