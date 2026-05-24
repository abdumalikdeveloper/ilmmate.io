/**
 * Roadmap router — AI-generated personal learning plans.
 *
 * Each user can have one active roadmap at a time. Old ones are archived
 * (status='completed' or 'abandoned') when a new one is created.
 *
 * Daily progress tracked via roadmapDayCompletion.
 */

import { z } from 'zod'
import { and, desc, eq, isNotNull, sql } from '@ilmmate/db'
import {
  roadmap,
  roadmapDayCompletion,
  user as userTable,
} from '@ilmmate/db/schema'
import { generateRoadmap, type Roadmap as AiRoadmap } from '@ilmmate/ai'
import { router, protectedProcedure, publicProcedure } from '../trpc'
import { TRPCError } from '@trpc/server'
import { recordActivity } from '../activity-feed'

export const roadmapRouter = router({
  /** Generate a new roadmap. Archives any active one. */
  create: protectedProcedure
    .input(
      z.object({
        goal: z.string().min(5).max(200),
        durationDays: z.number().int().min(7).max(90),
        dailyMinutes: z.number().int().min(15).max(180),
        level: z.enum(['beginner', 'intermediate', 'advanced']),
        context: z.string().max(500).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Archive existing active roadmap
      await ctx.db
        .update(roadmap)
        .set({ status: 'abandoned' })
        .where(
          and(
            eq(roadmap.userId, ctx.user.id),
            eq(roadmap.status, 'active'),
          ),
        )

      // Generate via AI
      let plan: AiRoadmap
      try {
        plan = await generateRoadmap({
          goal: input.goal,
          durationDays: input.durationDays,
          dailyMinutes: input.dailyMinutes,
          level: input.level,
          context: input.context,
        })
      } catch (err) {
        const raw = err instanceof Error ? err.message : String(err)
        // Translate common Gemini errors to user-friendly Uzbek messages
        let userMessage: string
        if (/fetch failed|network|timeout/i.test(raw)) {
          userMessage =
            "Internet ulanmadi yoki AI xizmati javob bermadi. Qayta urinib ko'ring."
        } else if (/quota|rate limit|429/i.test(raw)) {
          userMessage =
            "AI xizmati hozir band. Bir necha daqiqadan keyin qayta urinib ko'ring."
        } else if (/MAX_TOKENS|yaroqsiz JSON/i.test(raw)) {
          userMessage =
            "Reja juda katta bo'ldi. Kunlar sonini kamaytirib qayta urinib ko'ring."
        } else if (/safety|blocked/i.test(raw)) {
          userMessage =
            "Maqsadingiz AI tomonidan rad etildi. Boshqacha so'zlar bilan yozib ko'ring."
        } else {
          userMessage = `Reja yaratib bo'lmadi: ${raw}`
        }
        console.error('[roadmap.create] AI generation failed:', raw)
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: userMessage,
        })
      }

      const [row] = await ctx.db
        .insert(roadmap)
        .values({
          userId: ctx.user.id,
          title: plan.title,
          goal: input.goal,
          durationDays: input.durationDays,
          dailyMinutes: input.dailyMinutes,
          level: input.level,
          planJson: plan,
          status: 'active',
        })
        .returning({ id: roadmap.id })

      return { id: row!.id, plan }
    }),

  /** Get the user's active roadmap (or null) with completion status. */
  getActive: protectedProcedure.query(async ({ ctx }) => {
    const r = await ctx.db.query.roadmap.findFirst({
      where: and(eq(roadmap.userId, ctx.user.id), eq(roadmap.status, 'active')),
      orderBy: [desc(roadmap.createdAt)],
    })
    if (!r) return null

    // Get completed day numbers
    const completions = await ctx.db
      .select({ dayNumber: roadmapDayCompletion.dayNumber })
      .from(roadmapDayCompletion)
      .where(eq(roadmapDayCompletion.roadmapId, r.id))

    const completedDays = new Set(completions.map((c) => c.dayNumber))

    // Compute "today's day" relative to start
    const start = new Date(r.startedAt)
    start.setHours(0, 0, 0, 0)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const daysSinceStart = Math.floor(
      (today.getTime() - start.getTime()) / 86_400_000,
    )
    // Day 1 = startedAt day, so today's day = daysSinceStart + 1
    const todayDay = Math.max(1, daysSinceStart + 1)

    return {
      id: r.id,
      title: r.title,
      goal: r.goal,
      durationDays: r.durationDays,
      dailyMinutes: r.dailyMinutes,
      level: r.level,
      plan: r.planJson as AiRoadmap,
      startedAt: r.startedAt,
      completedDays: Array.from(completedDays).sort((a, b) => a - b),
      todayDay,
      isPublic: r.isPublic === 1,
      publicDescription: r.publicDescription,
    }
  }),

  /** Mark a day complete (idempotent). */
  markDayComplete: protectedProcedure
    .input(
      z.object({
        roadmapId: z.string().uuid(),
        dayNumber: z.number().int().min(1).max(365),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Verify ownership
      const r = await ctx.db.query.roadmap.findFirst({
        where: and(
          eq(roadmap.id, input.roadmapId),
          eq(roadmap.userId, ctx.user.id),
        ),
        columns: { id: true, durationDays: true, title: true },
      })
      if (!r) throw new TRPCError({ code: 'NOT_FOUND' })

      // Insert (ON CONFLICT does nothing — but we have no unique here yet, so check first)
      const existing = await ctx.db.query.roadmapDayCompletion.findFirst({
        where: and(
          eq(roadmapDayCompletion.roadmapId, input.roadmapId),
          eq(roadmapDayCompletion.dayNumber, input.dayNumber),
        ),
      })
      if (existing) return { alreadyDone: true }

      await ctx.db.insert(roadmapDayCompletion).values({
        userId: ctx.user.id,
        roadmapId: input.roadmapId,
        dayNumber: input.dayNumber,
      })

      // If all days complete → mark roadmap completed
      const totalDoneRow = await ctx.db
        .select({ count: sql<number>`count(*)::int` })
        .from(roadmapDayCompletion)
        .where(eq(roadmapDayCompletion.roadmapId, input.roadmapId))
      if ((totalDoneRow[0]?.count ?? 0) >= r.durationDays) {
        await ctx.db
          .update(roadmap)
          .set({ status: 'completed', completedAt: new Date() })
          .where(eq(roadmap.id, input.roadmapId))

        // Record for feed
        void recordActivity(ctx.db, ctx.user.id, 'roadmap_complete', {
          roadmapId: input.roadmapId,
          title: r.title,
          durationDays: r.durationDays,
        }).catch((err) => console.error('[activity:roadmap]', err))

        return { alreadyDone: false, finished: true }
      }

      return { alreadyDone: false, finished: false }
    }),

  /** Abandon the current active roadmap. */
  abandon: protectedProcedure
    .input(z.object({ roadmapId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .update(roadmap)
        .set({ status: 'abandoned' })
        .where(
          and(
            eq(roadmap.id, input.roadmapId),
            eq(roadmap.userId, ctx.user.id),
          ),
        )
      return { success: true }
    }),

  // ─── Public roadmap (Phase 9a-5) ─────────────────────────

  /** Make a roadmap public. */
  publish: protectedProcedure
    .input(
      z.object({
        roadmapId: z.string().uuid(),
        description: z.string().min(20).max(500),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const r = await ctx.db.query.roadmap.findFirst({
        where: and(
          eq(roadmap.id, input.roadmapId),
          eq(roadmap.userId, ctx.user.id),
        ),
        columns: { id: true },
      })
      if (!r) throw new TRPCError({ code: 'NOT_FOUND' })

      await ctx.db
        .update(roadmap)
        .set({
          isPublic: 1,
          publishedAt: new Date(),
          publicDescription: input.description.trim(),
        })
        .where(eq(roadmap.id, input.roadmapId))

      return { success: true }
    }),

  /** Revert a roadmap to private. */
  unpublish: protectedProcedure
    .input(z.object({ roadmapId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .update(roadmap)
        .set({ isPublic: 0, publishedAt: null })
        .where(
          and(
            eq(roadmap.id, input.roadmapId),
            eq(roadmap.userId, ctx.user.id),
          ),
        )
      return { success: true }
    }),

  /** Browse public roadmaps. */
  explore: publicProcedure
    .input(
      z
        .object({
          sort: z
            .enum(['recent', 'most-forked'])
            .default('recent'),
          limit: z.number().int().min(1).max(50).default(30),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      const sort = input?.sort ?? 'recent'
      const limit = input?.limit ?? 30

      const orderBy =
        sort === 'most-forked'
          ? desc(roadmap.forkCount)
          : desc(roadmap.publishedAt)

      const rows = await ctx.db
        .select({
          id: roadmap.id,
          title: roadmap.title,
          goal: roadmap.goal,
          durationDays: roadmap.durationDays,
          dailyMinutes: roadmap.dailyMinutes,
          level: roadmap.level,
          publicDescription: roadmap.publicDescription,
          forkCount: roadmap.forkCount,
          publishedAt: roadmap.publishedAt,
          authorId: roadmap.userId,
          authorUsername: userTable.username,
          authorName: userTable.name,
          authorImage: userTable.image,
        })
        .from(roadmap)
        .innerJoin(userTable, eq(roadmap.userId, userTable.id))
        .where(
          and(
            eq(roadmap.isPublic, 1),
            isNotNull(roadmap.publishedAt),
          ),
        )
        .orderBy(orderBy)
        .limit(limit)

      return rows
    }),

  /** Get public roadmap detail (anyone can view). */
  getPublic: publicProcedure
    .input(z.object({ roadmapId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const r = await ctx.db
        .select({
          id: roadmap.id,
          title: roadmap.title,
          goal: roadmap.goal,
          durationDays: roadmap.durationDays,
          dailyMinutes: roadmap.dailyMinutes,
          level: roadmap.level,
          planJson: roadmap.planJson,
          publicDescription: roadmap.publicDescription,
          forkCount: roadmap.forkCount,
          publishedAt: roadmap.publishedAt,
          authorId: roadmap.userId,
          authorUsername: userTable.username,
          authorName: userTable.name,
          authorImage: userTable.image,
        })
        .from(roadmap)
        .innerJoin(userTable, eq(roadmap.userId, userTable.id))
        .where(
          and(
            eq(roadmap.id, input.roadmapId),
            eq(roadmap.isPublic, 1),
          ),
        )
        .limit(1)

      return r[0] ?? null
    }),

  /**
   * Fork a public roadmap into your own active roadmap.
   *
   * Creates a new roadmap copy in user's account, starting today.
   * Increments source's forkCount. Source plan/duration is preserved.
   *
   * If user already has an active roadmap, returns error.
   */
  fork: protectedProcedure
    .input(z.object({ roadmapId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      // Verify source is public
      const source = await ctx.db.query.roadmap.findFirst({
        where: and(
          eq(roadmap.id, input.roadmapId),
          eq(roadmap.isPublic, 1),
        ),
      })
      if (!source) throw new TRPCError({ code: 'NOT_FOUND' })

      // Can't fork your own
      if (source.userId === ctx.user.id) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: "O'zingiznikini qabul qila olmaysiz",
        })
      }

      // Check if user has active roadmap already
      const activeExisting = await ctx.db.query.roadmap.findFirst({
        where: and(
          eq(roadmap.userId, ctx.user.id),
          eq(roadmap.status, 'active'),
        ),
        columns: { id: true },
      })
      if (activeExisting) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message:
            "Sizda allaqachon faol yo'l xaritasi bor. Avval uni tugating yoki bekor qiling.",
        })
      }

      // Create the fork
      const [copy] = await ctx.db
        .insert(roadmap)
        .values({
          userId: ctx.user.id,
          title: source.title,
          goal: source.goal,
          durationDays: source.durationDays,
          dailyMinutes: source.dailyMinutes,
          level: source.level,
          planJson: source.planJson,
          status: 'active',
          isPublic: 0, // fork is private by default
          originalRoadmapId: source.id,
        })
        .returning({ id: roadmap.id })

      if (!copy) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR' })

      // Bump source's forkCount
      await ctx.db
        .update(roadmap)
        .set({ forkCount: sql`${roadmap.forkCount} + 1` })
        .where(eq(roadmap.id, source.id))

      return { roadmapId: copy.id }
    }),
})
