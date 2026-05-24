/**
 * Challenge router — group Nur competitions.
 *
 * Lifecycle:
 *   pending → active → finished
 *
 * Pending: members join via code (3-6 max, owner included)
 * Active: owner clicks "Start"; runs for durationDays (default 7)
 * Finished: lazy finalization on next view — winner gets bonusNur
 *
 * No cron job required for MVP — `finalizeIfDue` runs inside `get()`
 * whenever someone visits the detail page.
 *
 * Endpoints:
 *   - create({ name, durationDays?, bonusNur? })
 *   - join({ code })
 *   - leave({ challengeId })
 *   - start({ challengeId })      — owner only, must have ≥2 members
 *   - cancel({ challengeId })     — owner only, only if pending
 *   - listMine()
 *   - get({ challengeId })        — includes live ranking
 */

import { z } from 'zod'
import { and, desc, eq, gte, inArray, isNull, sql } from '@ilmmate/db'
import type { Db } from '@ilmmate/db'
import {
  challengeGroup,
  challengeMember,
  nurTransaction,
  user as userTable,
} from '@ilmmate/db/schema'
import { router, protectedProcedure } from '../trpc'
import { TRPCError } from '@trpc/server'
import { awardNur } from '../nur'

const MAX_MEMBERS = 6
const MIN_TO_START = 2

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

/**
 * Sum Nur transactions per member between startedAt and now (or endsAt).
 * Returns array sorted descending by total.
 */
async function computeRanking(
  db: Db,
  challengeId: string,
  startedAt: Date,
  endsAt: Date,
): Promise<
  Array<{
    userId: string
    username: string | null
    name: string | null
    image: string | null
    total: number
  }>
> {
  // Get members
  const members = await db
    .select({
      userId: challengeMember.userId,
      username: userTable.username,
      name: userTable.name,
      image: userTable.image,
    })
    .from(challengeMember)
    .innerJoin(userTable, eq(challengeMember.userId, userTable.id))
    .where(eq(challengeMember.challengeId, challengeId))

  if (members.length === 0) return []

  const ids = members.map((m) => m.userId)
  const now = new Date()
  const upperBound = endsAt < now ? endsAt : now

  // Sum Nur in window
  const totals = await db
    .select({
      userId: nurTransaction.userId,
      sum: sql<number>`coalesce(sum(${nurTransaction.delta}), 0)::int`,
    })
    .from(nurTransaction)
    .where(
      and(
        inArray(nurTransaction.userId, ids),
        gte(nurTransaction.createdAt, startedAt),
        sql`${nurTransaction.createdAt} <= ${upperBound.toISOString()}`,
        sql`${nurTransaction.delta} > 0`,
      ),
    )
    .groupBy(nurTransaction.userId)

  const totalMap = new Map(totals.map((t) => [t.userId, t.sum]))

  return members
    .map((m) => ({
      ...m,
      total: totalMap.get(m.userId) ?? 0,
    }))
    .sort((a, b) => b.total - a.total)
}

/**
 * Finalize a challenge if its endsAt has passed. Awards bonus to winner.
 * Idempotent — sets status='finished' so re-entry is a no-op.
 */
async function finalizeIfDue(
  db: Db,
  challengeId: string,
): Promise<{ winnerId: string | null } | null> {
  const c = await db.query.challengeGroup.findFirst({
    where: eq(challengeGroup.id, challengeId),
  })
  if (!c || c.status !== 'active') return null
  if (!c.endsAt || c.endsAt > new Date()) return null

  // Compute final ranking
  const ranking = await computeRanking(
    db,
    challengeId,
    c.startedAt!,
    c.endsAt,
  )
  const winner = ranking[0]
  // Tie or no participation — no winner
  const winnerId = winner && winner.total > 0 ? winner.userId : null

  await db
    .update(challengeGroup)
    .set({ status: 'finished', winnerId })
    .where(eq(challengeGroup.id, challengeId))

  // Award bonus Nur to winner
  if (winnerId) {
    await awardNur(db, {
      userId: winnerId,
      reason: 'challenge_win',
      refType: 'challenge',
      refId: challengeId,
      // Override default amount with custom bonus
      overrideAmount: c.bonusNur,
    }).catch((err) => console.error('[challenge:award_nur]', err))
  }

  return { winnerId }
}

export const challengeRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(2).max(60),
        durationDays: z.number().int().min(1).max(30).default(7),
        bonusNur: z.number().int().min(50).max(500).default(100),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      let code = ''
      let attempts = 0
      while (attempts < 5) {
        code = generateCode()
        const exists = await ctx.db.query.challengeGroup.findFirst({
          where: eq(challengeGroup.code, code),
          columns: { id: true },
        })
        if (!exists) break
        attempts++
      }
      if (attempts >= 5)
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR' })

      const [row] = await ctx.db
        .insert(challengeGroup)
        .values({
          code,
          name: input.name.trim(),
          ownerId: ctx.user.id,
          durationDays: input.durationDays,
          bonusNur: input.bonusNur,
        })
        .returning({ id: challengeGroup.id })

      if (!row) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR' })

      await ctx.db.insert(challengeMember).values({
        challengeId: row.id,
        userId: ctx.user.id,
      })

      return { id: row.id, code }
    }),

  join: protectedProcedure
    .input(z.object({ code: z.string().length(6).toUpperCase() }))
    .mutation(async ({ ctx, input }) => {
      const target = await ctx.db.query.challengeGroup.findFirst({
        where: eq(challengeGroup.code, input.code),
        columns: { id: true, name: true, status: true },
      })
      if (!target)
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Bu kodli musobaqa topilmadi',
        })
      if (target.status !== 'pending') {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message:
            target.status === 'active'
              ? 'Musobaqa allaqachon boshlangan'
              : 'Musobaqa tugagan',
        })
      }

      const [countRow] = await ctx.db
        .select({ c: sql<number>`count(*)::int` })
        .from(challengeMember)
        .where(eq(challengeMember.challengeId, target.id))
      if ((countRow?.c ?? 0) >= MAX_MEMBERS) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Musobaqa to'la (max ${MAX_MEMBERS} kishi)`,
        })
      }

      const existing = await ctx.db.query.challengeMember.findFirst({
        where: and(
          eq(challengeMember.challengeId, target.id),
          eq(challengeMember.userId, ctx.user.id),
        ),
      })
      if (existing) {
        return {
          challengeId: target.id,
          name: target.name,
          alreadyMember: true,
        }
      }

      await ctx.db.insert(challengeMember).values({
        challengeId: target.id,
        userId: ctx.user.id,
      })

      return {
        challengeId: target.id,
        name: target.name,
        alreadyMember: false,
      }
    }),

  leave: protectedProcedure
    .input(z.object({ challengeId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const c = await ctx.db.query.challengeGroup.findFirst({
        where: eq(challengeGroup.id, input.challengeId),
        columns: { ownerId: true, status: true },
      })
      if (!c) throw new TRPCError({ code: 'NOT_FOUND' })

      if (c.ownerId === ctx.user.id) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Egasi chiqa olmaydi. Musobaqani bekor qiling.',
        })
      }
      if (c.status === 'active') {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: "Musobaqa boshlangan — chiqib bo'lmaydi.",
        })
      }

      await ctx.db
        .delete(challengeMember)
        .where(
          and(
            eq(challengeMember.challengeId, input.challengeId),
            eq(challengeMember.userId, ctx.user.id),
          ),
        )

      return { success: true }
    }),

  /** Owner starts the challenge. Locks new joins. */
  start: protectedProcedure
    .input(z.object({ challengeId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const c = await ctx.db.query.challengeGroup.findFirst({
        where: and(
          eq(challengeGroup.id, input.challengeId),
          eq(challengeGroup.ownerId, ctx.user.id),
        ),
      })
      if (!c) throw new TRPCError({ code: 'FORBIDDEN' })
      if (c.status !== 'pending') {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Musobaqa allaqachon boshlangan yoki tugagan',
        })
      }

      const [countRow] = await ctx.db
        .select({ c: sql<number>`count(*)::int` })
        .from(challengeMember)
        .where(eq(challengeMember.challengeId, input.challengeId))
      if ((countRow?.c ?? 0) < MIN_TO_START) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Boshlash uchun kamida ${MIN_TO_START} kishi kerak`,
        })
      }

      const now = new Date()
      const endsAt = new Date(now)
      endsAt.setDate(endsAt.getDate() + c.durationDays)

      await ctx.db
        .update(challengeGroup)
        .set({ status: 'active', startedAt: now, endsAt })
        .where(eq(challengeGroup.id, input.challengeId))

      return { success: true, endsAt }
    }),

  cancel: protectedProcedure
    .input(z.object({ challengeId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const c = await ctx.db.query.challengeGroup.findFirst({
        where: and(
          eq(challengeGroup.id, input.challengeId),
          eq(challengeGroup.ownerId, ctx.user.id),
        ),
        columns: { id: true, status: true },
      })
      if (!c) throw new TRPCError({ code: 'FORBIDDEN' })
      if (c.status !== 'pending') {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Faqat boshlanmagan musobaqani bekor qilish mumkin',
        })
      }

      await ctx.db
        .update(challengeGroup)
        .set({ status: 'cancelled' })
        .where(eq(challengeGroup.id, input.challengeId))

      return { success: true }
    }),

  listMine: protectedProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        id: challengeGroup.id,
        code: challengeGroup.code,
        name: challengeGroup.name,
        status: challengeGroup.status,
        startedAt: challengeGroup.startedAt,
        endsAt: challengeGroup.endsAt,
        durationDays: challengeGroup.durationDays,
        bonusNur: challengeGroup.bonusNur,
        ownerId: challengeGroup.ownerId,
        winnerId: challengeGroup.winnerId,
      })
      .from(challengeMember)
      .innerJoin(
        challengeGroup,
        eq(challengeMember.challengeId, challengeGroup.id),
      )
      .where(eq(challengeMember.userId, ctx.user.id))
      .orderBy(desc(challengeMember.joinedAt))

    return rows
  }),

  get: protectedProcedure
    .input(z.object({ challengeId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      // Membership check
      const me = await ctx.db.query.challengeMember.findFirst({
        where: and(
          eq(challengeMember.challengeId, input.challengeId),
          eq(challengeMember.userId, ctx.user.id),
        ),
      })
      if (!me) throw new TRPCError({ code: 'FORBIDDEN' })

      // Lazy finalize if due
      await finalizeIfDue(ctx.db, input.challengeId)

      const c = await ctx.db.query.challengeGroup.findFirst({
        where: eq(challengeGroup.id, input.challengeId),
      })
      if (!c) throw new TRPCError({ code: 'NOT_FOUND' })

      // Compute ranking if active or finished
      let ranking: Awaited<ReturnType<typeof computeRanking>> = []
      if (c.status === 'active' || c.status === 'finished') {
        ranking = await computeRanking(
          ctx.db,
          input.challengeId,
          c.startedAt!,
          c.endsAt!,
        )
      } else {
        // Pending — just list members with 0 total
        const members = await ctx.db
          .select({
            userId: challengeMember.userId,
            username: userTable.username,
            name: userTable.name,
            image: userTable.image,
          })
          .from(challengeMember)
          .innerJoin(userTable, eq(challengeMember.userId, userTable.id))
          .where(eq(challengeMember.challengeId, input.challengeId))
        ranking = members.map((m) => ({ ...m, total: 0 }))
      }

      return {
        id: c.id,
        code: c.code,
        name: c.name,
        status: c.status,
        startedAt: c.startedAt,
        endsAt: c.endsAt,
        durationDays: c.durationDays,
        bonusNur: c.bonusNur,
        winnerId: c.winnerId,
        myRole: c.ownerId === ctx.user.id ? 'owner' : 'member',
        ranking,
      }
    }),
})
