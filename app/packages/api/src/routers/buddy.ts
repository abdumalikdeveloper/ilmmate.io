/**
 * Buddy router — study partner matching + direct messages.
 *
 * Two parts:
 *   Part 1 — Buddy intent (matching)
 *   Part 2 — Direct messages between users who share buddy intent OR follow each other
 *
 * DM permission rules:
 *   A can send to B if:
 *     (A and B both have active buddyIntent) OR
 *     (A follows B AND B follows A) — mutual follow
 *     AND B has not blocked A
 *
 * Endpoints (buddy):
 *   - setIntent({ goal, subject?, bio?, isActive? }) — UPSERT my intent
 *   - clearIntent()
 *   - myIntent()
 *   - findMatches() — list candidates ordered by match score
 *
 * Endpoints (DM):
 *   - send({ toUsername, body })
 *   - listConversations()
 *   - getConversation({ withUsername, limit? })
 *   - markRead({ withUsername })
 *   - unreadCount()
 *   - block({ username })
 *   - unblock({ username })
 *   - listBlocks()
 */

import { z } from 'zod'
import { and, desc, eq, ne, or, sql, isNull, inArray } from '@ilmmate/db'
import type { Db } from '@ilmmate/db'
import {
  buddyIntent,
  directMessage,
  dmBlock,
  userFollow,
  user as userTable,
} from '@ilmmate/db/schema'
import { router, protectedProcedure } from '../trpc'
import { TRPCError } from '@trpc/server'

const GOAL = z.enum(['dtm', 'ielts', 'sat', 'school', 'self_study', 'other'])

export const buddyRouter = router({
  // ─── Part 1: Intent + matching ─────────────────────────

  setIntent: protectedProcedure
    .input(
      z.object({
        goal: GOAL,
        goalCustom: z.string().max(60).optional(),
        subject: z.string().max(64).optional(),
        bio: z.string().max(300).optional(),
        isActive: z.boolean().default(true),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // For 'other', keep the user's custom label; otherwise clear it.
      const goalCustom =
        input.goal === 'other' ? input.goalCustom?.trim() || null : null

      const existing = await ctx.db.query.buddyIntent.findFirst({
        where: eq(buddyIntent.userId, ctx.user.id),
      })

      if (existing) {
        await ctx.db
          .update(buddyIntent)
          .set({
            goal: input.goal,
            goalCustom,
            subject: input.subject?.trim() || null,
            bio: input.bio?.trim() || null,
            isActive: input.isActive ? 1 : 0,
            updatedAt: new Date(),
          })
          .where(eq(buddyIntent.userId, ctx.user.id))
      } else {
        await ctx.db.insert(buddyIntent).values({
          userId: ctx.user.id,
          goal: input.goal,
          goalCustom,
          subject: input.subject?.trim() || null,
          bio: input.bio?.trim() || null,
          isActive: input.isActive ? 1 : 0,
        })
      }
      return { success: true }
    }),

  clearIntent: protectedProcedure.mutation(async ({ ctx }) => {
    await ctx.db
      .delete(buddyIntent)
      .where(eq(buddyIntent.userId, ctx.user.id))
    return { success: true }
  }),

  myIntent: protectedProcedure.query(async ({ ctx }) => {
    const row = await ctx.db.query.buddyIntent.findFirst({
      where: eq(buddyIntent.userId, ctx.user.id),
    })
    return row ?? null
  }),

  /**
   * Find study buddy candidates.
   * Scoring:
   *   +30 if same goal
   *   +20 if same subject (case-insensitive)
   *   +10 if same grade
   *   +10 if same city
   *   +5 if level within 2 of mine (nur_balance range)
   *
   * Returns top 20 sorted by score desc.
   */
  findMatches: protectedProcedure.query(async ({ ctx }) => {
    const me = await ctx.db.query.user.findFirst({
      where: eq(userTable.id, ctx.user.id),
      columns: {
        grade: true,
        city: true,
        nurBalance: true,
      },
    })

    const myIntent = await ctx.db.query.buddyIntent.findFirst({
      where: eq(buddyIntent.userId, ctx.user.id),
    })
    if (!myIntent || myIntent.isActive !== 1) {
      return { needsIntent: true, matches: [] as Match[] }
    }

    // Get candidates with active buddyIntent (not me)
    const candidates = await ctx.db
      .select({
        userId: buddyIntent.userId,
        goal: buddyIntent.goal,
        goalCustom: buddyIntent.goalCustom,
        subject: buddyIntent.subject,
        bio: buddyIntent.bio,
        username: userTable.username,
        name: userTable.name,
        image: userTable.image,
        grade: userTable.grade,
        city: userTable.city,
        nurBalance: userTable.nurBalance,
      })
      .from(buddyIntent)
      .innerJoin(userTable, eq(buddyIntent.userId, userTable.id))
      .where(
        and(
          eq(buddyIntent.isActive, 1),
          ne(buddyIntent.userId, ctx.user.id),
        ),
      )
      .limit(200) // Cap for performance

    const matches: Match[] = candidates
      .map((c) => {
        let score = 0
        const reasons: string[] = []

        if (c.goal === myIntent.goal) {
          score += 30
          reasons.push('Bir xil maqsad')
        }
        if (
          c.subject &&
          myIntent.subject &&
          c.subject.toLowerCase() === myIntent.subject.toLowerCase()
        ) {
          score += 20
          reasons.push('Bir xil fan')
        }
        if (c.grade && me?.grade && c.grade === me.grade) {
          score += 10
          reasons.push("O'xshash daraja")
        }
        if (c.city && me?.city && c.city === me.city) {
          score += 10
          reasons.push('Bir shahar')
        }
        if (
          me?.nurBalance != null &&
          Math.abs(c.nurBalance - me.nurBalance) < 500
        ) {
          score += 5
          reasons.push("O'xshash bilim")
        }

        return {
          userId: c.userId,
          username: c.username,
          name: c.name,
          image: c.image,
          goal: c.goal,
          goalCustom: c.goalCustom,
          subject: c.subject,
          bio: c.bio,
          city: c.city,
          grade: c.grade,
          score,
          reasons,
        }
      })
      .filter((m) => m.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20)

    return { needsIntent: false, matches }
  }),

  // ─── Part 2: Direct Messages ──────────────────────────

  /** Check if I'm allowed to message a user. */
  canDM: protectedProcedure
    .input(z.object({ username: z.string().min(3).max(20) }))
    .query(async ({ ctx, input }) => {
      const target = await ctx.db.query.user.findFirst({
        where: eq(userTable.username, input.username),
        columns: { id: true },
      })
      if (!target) return { allowed: false, reason: 'not_found' as const }
      if (target.id === ctx.user.id)
        return { allowed: false, reason: 'self' as const }

      return checkDmAllowed(ctx.db, ctx.user.id, target.id)
    }),

  send: protectedProcedure
    .input(
      z.object({
        toUsername: z.string().min(3).max(20),
        body: z.string().min(1).max(2000),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const target = await ctx.db.query.user.findFirst({
        where: eq(userTable.username, input.toUsername),
        columns: { id: true },
      })
      if (!target) throw new TRPCError({ code: 'NOT_FOUND' })
      if (target.id === ctx.user.id) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: "O'zingizga yozolmaysiz",
        })
      }

      const check = await checkDmAllowed(ctx.db, ctx.user.id, target.id)
      if (!check.allowed) {
        const message =
          check.reason === 'blocked'
            ? 'Bu foydalanuvchi sizni bloklagan'
            : check.reason === 'no_relationship'
              ? "Xabar yozish uchun ikkalangiz ham buddy izlashda bo'lishingiz yoki bir-biringizni kuzatishingiz kerak"
              : 'Xabar yuborib bo\'lmadi'
        throw new TRPCError({ code: 'FORBIDDEN', message })
      }

      const [row] = await ctx.db
        .insert(directMessage)
        .values({
          fromUserId: ctx.user.id,
          toUserId: target.id,
          body: input.body.trim(),
        })
        .returning({ id: directMessage.id })

      // In-app notification to the recipient (best-effort).
      void import('../notifications')
        .then((m) => m.notifyDmInApp(ctx.db, target.id, ctx.user.id))
        .catch((err) => console.error('[notifyDmInApp]', err))

      return { id: row!.id }
    }),

  /**
   * List my conversations — one entry per distinct partner,
   * with last message preview + unread count.
   */
  listConversations: protectedProcedure.query(async ({ ctx }) => {
    // Get all messages I sent or received, group by partner
    // Subquery: for each partner, last message + unread count
    // Drizzle doesn't have a clean "row per group" — do in two passes.

    const all = await ctx.db
      .select({
        id: directMessage.id,
        fromUserId: directMessage.fromUserId,
        toUserId: directMessage.toUserId,
        body: directMessage.body,
        readAt: directMessage.readAt,
        createdAt: directMessage.createdAt,
      })
      .from(directMessage)
      .where(
        and(
          or(
            eq(directMessage.fromUserId, ctx.user.id),
            eq(directMessage.toUserId, ctx.user.id),
          )!,
          isNull(directMessage.deletedAt),
        ),
      )
      .orderBy(desc(directMessage.createdAt))
      .limit(500)

    // Group by partner
    const partners = new Map<
      string,
      {
        lastMessage: string
        lastAt: Date
        lastIsMine: boolean
        unread: number
      }
    >()
    for (const m of all) {
      const partnerId =
        m.fromUserId === ctx.user.id ? m.toUserId : m.fromUserId
      const existing = partners.get(partnerId)
      const isMine = m.fromUserId === ctx.user.id
      const isUnreadForMe = !isMine && m.readAt === null

      if (!existing) {
        partners.set(partnerId, {
          lastMessage: m.body,
          lastAt: m.createdAt,
          lastIsMine: isMine,
          unread: isUnreadForMe ? 1 : 0,
        })
      } else {
        if (isUnreadForMe) existing.unread++
      }
    }

    if (partners.size === 0) return []

    // Get user info for all partners
    const partnerIds = Array.from(partners.keys())
    const users = await ctx.db
      .select({
        id: userTable.id,
        username: userTable.username,
        name: userTable.name,
        image: userTable.image,
      })
      .from(userTable)
      .where(inArray(userTable.id, partnerIds))

    return users
      .map((u) => ({
        userId: u.id,
        username: u.username,
        name: u.name,
        image: u.image,
        ...partners.get(u.id)!,
      }))
      .sort((a, b) => b.lastAt.getTime() - a.lastAt.getTime())
  }),

  getConversation: protectedProcedure
    .input(
      z.object({
        withUsername: z.string().min(3).max(20),
        limit: z.number().int().min(1).max(100).default(50),
      }),
    )
    .query(async ({ ctx, input }) => {
      const partner = await ctx.db.query.user.findFirst({
        where: eq(userTable.username, input.withUsername),
        columns: {
          id: true,
          username: true,
          name: true,
          image: true,
        },
      })
      if (!partner) throw new TRPCError({ code: 'NOT_FOUND' })

      const messages = await ctx.db
        .select({
          id: directMessage.id,
          fromUserId: directMessage.fromUserId,
          body: directMessage.body,
          readAt: directMessage.readAt,
          createdAt: directMessage.createdAt,
        })
        .from(directMessage)
        .where(
          and(
            or(
              and(
                eq(directMessage.fromUserId, ctx.user.id),
                eq(directMessage.toUserId, partner.id),
              ),
              and(
                eq(directMessage.fromUserId, partner.id),
                eq(directMessage.toUserId, ctx.user.id),
              ),
            )!,
            isNull(directMessage.deletedAt),
          ),
        )
        .orderBy(desc(directMessage.createdAt))
        .limit(input.limit)

      // Return chronological order (oldest first)
      messages.reverse()

      return { partner, messages }
    }),

  /** Mark all received messages from a given partner as read. */
  markRead: protectedProcedure
    .input(z.object({ withUsername: z.string().min(3).max(20) }))
    .mutation(async ({ ctx, input }) => {
      const partner = await ctx.db.query.user.findFirst({
        where: eq(userTable.username, input.withUsername),
        columns: { id: true },
      })
      if (!partner) throw new TRPCError({ code: 'NOT_FOUND' })

      await ctx.db
        .update(directMessage)
        .set({ readAt: new Date() })
        .where(
          and(
            eq(directMessage.fromUserId, partner.id),
            eq(directMessage.toUserId, ctx.user.id),
            isNull(directMessage.readAt),
          ),
        )

      return { success: true }
    }),

  unreadCount: protectedProcedure.query(async ({ ctx }) => {
    const [row] = await ctx.db
      .select({ c: sql<number>`count(*)::int` })
      .from(directMessage)
      .where(
        and(
          eq(directMessage.toUserId, ctx.user.id),
          isNull(directMessage.readAt),
          isNull(directMessage.deletedAt),
        ),
      )
    return row?.c ?? 0
  }),

  block: protectedProcedure
    .input(z.object({ username: z.string().min(3).max(20) }))
    .mutation(async ({ ctx, input }) => {
      const target = await ctx.db.query.user.findFirst({
        where: eq(userTable.username, input.username),
        columns: { id: true },
      })
      if (!target) throw new TRPCError({ code: 'NOT_FOUND' })
      if (target.id === ctx.user.id) {
        throw new TRPCError({ code: 'BAD_REQUEST' })
      }

      const existing = await ctx.db.query.dmBlock.findFirst({
        where: and(
          eq(dmBlock.blockerId, ctx.user.id),
          eq(dmBlock.blockedId, target.id),
        ),
      })
      if (existing) return { alreadyBlocked: true }

      await ctx.db.insert(dmBlock).values({
        blockerId: ctx.user.id,
        blockedId: target.id,
      })

      return { alreadyBlocked: false }
    }),

  unblock: protectedProcedure
    .input(z.object({ username: z.string().min(3).max(20) }))
    .mutation(async ({ ctx, input }) => {
      const target = await ctx.db.query.user.findFirst({
        where: eq(userTable.username, input.username),
        columns: { id: true },
      })
      if (!target) throw new TRPCError({ code: 'NOT_FOUND' })

      await ctx.db
        .delete(dmBlock)
        .where(
          and(
            eq(dmBlock.blockerId, ctx.user.id),
            eq(dmBlock.blockedId, target.id),
          ),
        )

      return { success: true }
    }),
})

// ─── Types ──────────────────────────────────────────────

type Match = {
  userId: string
  username: string | null
  name: string | null
  image: string | null
  goal: string
  goalCustom: string | null
  subject: string | null
  bio: string | null
  city: string | null
  grade: string | null
  score: number
  reasons: string[]
}

// ─── Helpers ────────────────────────────────────────────

/**
 * Check if user A can DM user B.
 *
 * Requirements (any of):
 *   - Both have active buddyIntent
 *   - They mutually follow each other
 *
 * And not blocked.
 */
async function checkDmAllowed(
  db: Db,
  fromUserId: string,
  toUserId: string,
): Promise<
  | { allowed: true }
  | {
      allowed: false
      reason: 'blocked' | 'no_relationship' | 'not_found'
    }
> {
  // Check block (either direction blocks)
  const blockExists = await db.query.dmBlock.findFirst({
    where: or(
      and(
        eq(dmBlock.blockerId, toUserId),
        eq(dmBlock.blockedId, fromUserId),
      ),
      and(
        eq(dmBlock.blockerId, fromUserId),
        eq(dmBlock.blockedId, toUserId),
      ),
    ),
    columns: { id: true },
  })
  if (blockExists)
    return { allowed: false, reason: 'blocked' }

  // Path 1: both have active buddyIntent
  const intents = await db
    .select({ userId: buddyIntent.userId })
    .from(buddyIntent)
    .where(
      and(
        inArray(buddyIntent.userId, [fromUserId, toUserId]),
        eq(buddyIntent.isActive, 1),
      ),
    )
  if (intents.length === 2) return { allowed: true }

  // Path 2: mutual follow
  const follows = await db
    .select({
      followerId: userFollow.followerId,
      followeeId: userFollow.followeeId,
    })
    .from(userFollow)
    .where(
      or(
        and(
          eq(userFollow.followerId, fromUserId),
          eq(userFollow.followeeId, toUserId),
        ),
        and(
          eq(userFollow.followerId, toUserId),
          eq(userFollow.followeeId, fromUserId),
        ),
      ),
    )
  const aFollowsB = follows.some(
    (f) => f.followerId === fromUserId && f.followeeId === toUserId,
  )
  const bFollowsA = follows.some(
    (f) => f.followerId === toUserId && f.followeeId === fromUserId,
  )
  if (aFollowsB && bFollowsA) return { allowed: true }

  return { allowed: false, reason: 'no_relationship' }
}
