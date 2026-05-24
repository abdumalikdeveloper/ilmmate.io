/**
 * Streak Buddy router — mutual streak groups.
 *
 * Mechanics:
 *   - 2-5 users form a buddy group (max 5 to keep responsibility tight)
 *   - Group has its own streak: extends only if ALL members were active today
 *   - If anyone misses → group streak resets to 0
 *   - Updates happen via /scheduled-jobs in production; for now, lazy compute
 *     when anyone fetches the group status
 *
 * Endpoints:
 *   - create({ name }) — owner creates group, gets 6-char code
 *   - join({ code }) — buddy joins
 *   - leave({ groupId })
 *   - listMine() — groups I'm in
 *   - get({ groupId }) — group details + recomputed streak
 *   - archive({ groupId }) — owner archives
 */

import { z } from 'zod'
import { and, desc, eq, gte, inArray, isNull, sql } from '@ilmmate/db'
import type { Db } from '@ilmmate/db'
import {
  streakBuddyGroup,
  streakBuddyMember,
  dailyActivity,
  user as userTable,
} from '@ilmmate/db/schema'
import { router, protectedProcedure } from '../trpc'
import { TRPCError } from '@trpc/server'

const MAX_MEMBERS = 5

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

/** YYYY-MM-DD for today in UTC (matches dailyActivity.day format). */
function todayStr(): string {
  return new Date().toISOString().slice(0, 10)
}

function dateStrDaysAgo(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString().slice(0, 10)
}

/**
 * Compute the group's actual current streak based on member activity.
 * Walks backwards from today; group streak = N if all members were active
 * each of the last N days.
 */
async function recomputeGroupStreak(
  db: Db,
  groupId: string,
  memberIds: string[],
): Promise<{ currentStreak: number; lastFullDay: string | null }> {
  if (memberIds.length === 0)
    return { currentStreak: 0, lastFullDay: null }

  // Get activity for last 60 days (cap to keep query small)
  const since = dateStrDaysAgo(60)
  const activity = await db
    .select({
      userId: dailyActivity.userId,
      day: dailyActivity.day,
    })
    .from(dailyActivity)
    .where(
      and(
        inArray(dailyActivity.userId, memberIds),
        gte(dailyActivity.day, since),
      ),
    )

  // Index: { day: Set<userId> }
  const byDay = new Map<string, Set<string>>()
  for (const a of activity) {
    if (!byDay.has(a.day)) byDay.set(a.day, new Set())
    byDay.get(a.day)!.add(a.userId)
  }

  // Walk backwards from today
  const today = todayStr()
  let streak = 0
  let lastFullDay: string | null = null
  let d = new Date()

  // If everyone was active today, start counting from today.
  // Otherwise check yesterday (forgiving — grace period for not yet done today)
  const memberCount = memberIds.length
  const todaySet = byDay.get(today)
  const todayFull = todaySet && todaySet.size >= memberCount

  if (!todayFull) {
    // Try yesterday — give grace until day reset
    d.setDate(d.getDate() - 1)
  }

  for (let i = 0; i < 60; i++) {
    const dayStr = d.toISOString().slice(0, 10)
    const set = byDay.get(dayStr)
    if (set && set.size >= memberCount) {
      streak++
      if (!lastFullDay) lastFullDay = dayStr
      d.setDate(d.getDate() - 1)
    } else {
      break
    }
  }

  return { currentStreak: streak, lastFullDay }
}

export const streakBuddyRouter = router({
  /** Create a new buddy group. */
  create: protectedProcedure
    .input(z.object({ name: z.string().min(2).max(60) }))
    .mutation(async ({ ctx, input }) => {
      let code = ''
      let attempts = 0
      while (attempts < 5) {
        code = generateCode()
        const exists = await ctx.db.query.streakBuddyGroup.findFirst({
          where: eq(streakBuddyGroup.code, code),
          columns: { id: true },
        })
        if (!exists) break
        attempts++
      }
      if (attempts >= 5) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR' })
      }

      const [row] = await ctx.db
        .insert(streakBuddyGroup)
        .values({
          code,
          name: input.name.trim(),
          ownerId: ctx.user.id,
        })
        .returning({ id: streakBuddyGroup.id })

      if (!row) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR' })

      // Auto-add owner as member
      await ctx.db.insert(streakBuddyMember).values({
        groupId: row.id,
        userId: ctx.user.id,
      })

      return { id: row.id, code }
    }),

  /** Join by code. */
  join: protectedProcedure
    .input(z.object({ code: z.string().length(6).toUpperCase() }))
    .mutation(async ({ ctx, input }) => {
      const target = await ctx.db.query.streakBuddyGroup.findFirst({
        where: and(
          eq(streakBuddyGroup.code, input.code),
          isNull(streakBuddyGroup.archivedAt),
        ),
        columns: { id: true, name: true },
      })
      if (!target) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Bu kodli guruh topilmadi',
        })
      }

      // Check size limit
      const [countRow] = await ctx.db
        .select({ c: sql<number>`count(*)::int` })
        .from(streakBuddyMember)
        .where(eq(streakBuddyMember.groupId, target.id))
      if ((countRow?.c ?? 0) >= MAX_MEMBERS) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Guruh to'la (max ${MAX_MEMBERS} kishi)`,
        })
      }

      // Already member?
      const existing = await ctx.db.query.streakBuddyMember.findFirst({
        where: and(
          eq(streakBuddyMember.groupId, target.id),
          eq(streakBuddyMember.userId, ctx.user.id),
        ),
      })
      if (existing) {
        return {
          groupId: target.id,
          name: target.name,
          alreadyMember: true,
        }
      }

      await ctx.db.insert(streakBuddyMember).values({
        groupId: target.id,
        userId: ctx.user.id,
      })

      return {
        groupId: target.id,
        name: target.name,
        alreadyMember: false,
      }
    }),

  leave: protectedProcedure
    .input(z.object({ groupId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const group = await ctx.db.query.streakBuddyGroup.findFirst({
        where: eq(streakBuddyGroup.id, input.groupId),
        columns: { ownerId: true },
      })
      if (!group) throw new TRPCError({ code: 'NOT_FOUND' })

      if (group.ownerId === ctx.user.id) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Egasi chiqa olmaydi. Guruhni arxivlang.',
        })
      }

      await ctx.db
        .delete(streakBuddyMember)
        .where(
          and(
            eq(streakBuddyMember.groupId, input.groupId),
            eq(streakBuddyMember.userId, ctx.user.id),
          ),
        )

      return { success: true }
    }),

  listMine: protectedProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        id: streakBuddyGroup.id,
        code: streakBuddyGroup.code,
        name: streakBuddyGroup.name,
        currentStreak: streakBuddyGroup.currentStreak,
        longestStreak: streakBuddyGroup.longestStreak,
        ownerId: streakBuddyGroup.ownerId,
        archivedAt: streakBuddyGroup.archivedAt,
      })
      .from(streakBuddyMember)
      .innerJoin(
        streakBuddyGroup,
        eq(streakBuddyMember.groupId, streakBuddyGroup.id),
      )
      .where(eq(streakBuddyMember.userId, ctx.user.id))
      .orderBy(desc(streakBuddyMember.joinedAt))

    return rows.filter((r) => !r.archivedAt)
  }),

  /**
   * Get group detail + recomputed streak.
   * Lazy compute: recalc happens on this call.
   */
  get: protectedProcedure
    .input(z.object({ groupId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      // Verify membership
      const me = await ctx.db.query.streakBuddyMember.findFirst({
        where: and(
          eq(streakBuddyMember.groupId, input.groupId),
          eq(streakBuddyMember.userId, ctx.user.id),
        ),
      })
      if (!me) throw new TRPCError({ code: 'FORBIDDEN' })

      const group = await ctx.db.query.streakBuddyGroup.findFirst({
        where: eq(streakBuddyGroup.id, input.groupId),
      })
      if (!group) throw new TRPCError({ code: 'NOT_FOUND' })

      // Get all members with user info and today's activity status
      const members = await ctx.db
        .select({
          userId: streakBuddyMember.userId,
          username: userTable.username,
          name: userTable.name,
          image: userTable.image,
          currentStreak: userTable.currentStreak,
          joinedAt: streakBuddyMember.joinedAt,
        })
        .from(streakBuddyMember)
        .innerJoin(userTable, eq(streakBuddyMember.userId, userTable.id))
        .where(eq(streakBuddyMember.groupId, input.groupId))

      const memberIds = members.map((m) => m.userId)

      // Today's activity check
      const today = todayStr()
      const activeToday = await ctx.db
        .select({ userId: dailyActivity.userId })
        .from(dailyActivity)
        .where(
          and(
            inArray(dailyActivity.userId, memberIds),
            eq(dailyActivity.day, today),
          ),
        )
      const activeSet = new Set(activeToday.map((a) => a.userId))

      // Recompute group streak
      const { currentStreak, lastFullDay } = await recomputeGroupStreak(
        ctx.db,
        input.groupId,
        memberIds,
      )

      // Update if changed
      if (
        currentStreak !== group.currentStreak ||
        lastFullDay !== group.lastFullDay
      ) {
        const longest = Math.max(group.longestStreak, currentStreak)
        await ctx.db
          .update(streakBuddyGroup)
          .set({
            currentStreak,
            longestStreak: longest,
            lastFullDay,
          })
          .where(eq(streakBuddyGroup.id, input.groupId))
      }

      return {
        id: group.id,
        code: group.code,
        name: group.name,
        ownerId: group.ownerId,
        myRole: group.ownerId === ctx.user.id ? 'owner' : 'member',
        currentStreak,
        longestStreak: Math.max(group.longestStreak, currentStreak),
        lastFullDay,
        members: members.map((m) => ({
          ...m,
          activeToday: activeSet.has(m.userId),
        })),
      }
    }),

  archive: protectedProcedure
    .input(z.object({ groupId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const group = await ctx.db.query.streakBuddyGroup.findFirst({
        where: and(
          eq(streakBuddyGroup.id, input.groupId),
          eq(streakBuddyGroup.ownerId, ctx.user.id),
        ),
      })
      if (!group) throw new TRPCError({ code: 'FORBIDDEN' })

      await ctx.db
        .update(streakBuddyGroup)
        .set({ archivedAt: new Date() })
        .where(eq(streakBuddyGroup.id, input.groupId))

      return { success: true }
    }),
})
