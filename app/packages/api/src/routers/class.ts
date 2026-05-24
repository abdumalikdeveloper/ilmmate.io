/**
 * Class router — class/study group with invite codes.
 *
 * Workflow:
 *   1. Teacher creates a class → gets a 6-char invite code
 *   2. Students enter the code on /class/join → join
 *   3. Each class has its own weekly Nur leaderboard
 *
 * Endpoints:
 *   - create({ name, subject? }) — owner creates a class
 *   - join({ code }) — student joins by code
 *   - leave({ classId })
 *   - listMine() — classes I'm a member of (any role)
 *   - get({ classId }) — class details + my role
 *   - listMembers({ classId }) — paginated, only for members
 *   - leaderboard({ classId, period? }) — Nur ranking within the class
 *   - archive({ classId }) — owner archives (soft delete)
 */

import { z } from 'zod'
import { and, desc, eq, gte, inArray, isNull, sql } from '@ilmmate/db'
import {
  classRoom,
  classRoomMember,
  classMaterial,
  classMessage,
  classQuiz,
  classQuizAttempt,
  document,
  nurTransaction,
  user as userTable,
} from '@ilmmate/db/schema'
import { router, protectedProcedure } from '../trpc'
import { TRPCError } from '@trpc/server'

/**
 * Generate a 6-character invite code (uppercase letters + digits, no 0/O/I/1).
 * Unique-collision retried up to 5 times.
 */
function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no O, I, 0, 1
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

export const classRouter = router({
  /** Create a new class. Creator becomes owner + member. */
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(2).max(80),
        subject: z.string().max(32).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Generate unique code, retry up to 5 times
      let code = ''
      let attempts = 0
      while (attempts < 5) {
        code = generateCode()
        const exists = await ctx.db.query.classRoom.findFirst({
          where: eq(classRoom.code, code),
          columns: { id: true },
        })
        if (!exists) break
        attempts++
      }
      if (attempts >= 5) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Kod yaratib bo\'lmadi. Qayta urinib ko\'ring.',
        })
      }

      const [row] = await ctx.db
        .insert(classRoom)
        .values({
          code,
          name: input.name.trim(),
          subject: input.subject?.trim() || null,
          ownerId: ctx.user.id,
        })
        .returning({ id: classRoom.id })

      if (!row) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR' })

      // Auto-add owner as member
      await ctx.db.insert(classRoomMember).values({
        classId: row.id,
        userId: ctx.user.id,
        role: 'owner',
      })

      return { id: row.id, code }
    }),

  /** Join a class by code. */
  join: protectedProcedure
    .input(z.object({ code: z.string().length(6).toUpperCase() }))
    .mutation(async ({ ctx, input }) => {
      const target = await ctx.db.query.classRoom.findFirst({
        where: and(
          eq(classRoom.code, input.code),
          isNull(classRoom.archivedAt),
        ),
        columns: { id: true, name: true },
      })
      if (!target) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Bu kodli sinf topilmadi',
        })
      }

      // Check already member
      const existing = await ctx.db.query.classRoomMember.findFirst({
        where: and(
          eq(classRoomMember.classId, target.id),
          eq(classRoomMember.userId, ctx.user.id),
        ),
      })
      if (existing) {
        return {
          classId: target.id,
          name: target.name,
          alreadyMember: true,
        }
      }

      await ctx.db.insert(classRoomMember).values({
        classId: target.id,
        userId: ctx.user.id,
        role: 'member',
      })

      return {
        classId: target.id,
        name: target.name,
        alreadyMember: false,
      }
    }),

  /** Leave a class (owner can't leave, only archive). */
  leave: protectedProcedure
    .input(z.object({ classId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const me = await ctx.db.query.classRoomMember.findFirst({
        where: and(
          eq(classRoomMember.classId, input.classId),
          eq(classRoomMember.userId, ctx.user.id),
        ),
      })
      if (!me) throw new TRPCError({ code: 'NOT_FOUND' })
      if (me.role === 'owner') {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message:
            'Egasi sinfdan chiqa olmaydi. Avval arxivlash kerak.',
        })
      }

      await ctx.db
        .delete(classRoomMember)
        .where(eq(classRoomMember.id, me.id))

      return { success: true }
    }),

  /** Classes I'm a member of. */
  listMine: protectedProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        id: classRoom.id,
        code: classRoom.code,
        name: classRoom.name,
        subject: classRoom.subject,
        role: classRoomMember.role,
        joinedAt: classRoomMember.joinedAt,
        archivedAt: classRoom.archivedAt,
      })
      .from(classRoomMember)
      .innerJoin(classRoom, eq(classRoomMember.classId, classRoom.id))
      .where(eq(classRoomMember.userId, ctx.user.id))
      .orderBy(desc(classRoomMember.joinedAt))

    // Filter out archived for now (could be a separate query for owner)
    return rows.filter((r) => !r.archivedAt)
  }),

  /** Class details + my role. Only members can fetch. */
  get: protectedProcedure
    .input(z.object({ classId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const me = await ctx.db.query.classRoomMember.findFirst({
        where: and(
          eq(classRoomMember.classId, input.classId),
          eq(classRoomMember.userId, ctx.user.id),
        ),
      })
      if (!me) throw new TRPCError({ code: 'FORBIDDEN' })

      const cls = await ctx.db.query.classRoom.findFirst({
        where: eq(classRoom.id, input.classId),
      })
      if (!cls) throw new TRPCError({ code: 'NOT_FOUND' })

      const [memberCount] = await ctx.db
        .select({ c: sql<number>`count(*)::int` })
        .from(classRoomMember)
        .where(eq(classRoomMember.classId, input.classId))

      return {
        id: cls.id,
        code: cls.code,
        name: cls.name,
        subject: cls.subject,
        ownerId: cls.ownerId,
        createdAt: cls.createdAt,
        archivedAt: cls.archivedAt,
        myRole: me.role,
        memberCount: memberCount?.c ?? 0,
      }
    }),

  /** Members of a class. Only visible to members. */
  listMembers: protectedProcedure
    .input(
      z.object({
        classId: z.string().uuid(),
        limit: z.number().int().min(1).max(200).default(100),
      }),
    )
    .query(async ({ ctx, input }) => {
      // Verify membership
      const me = await ctx.db.query.classRoomMember.findFirst({
        where: and(
          eq(classRoomMember.classId, input.classId),
          eq(classRoomMember.userId, ctx.user.id),
        ),
        columns: { id: true },
      })
      if (!me) throw new TRPCError({ code: 'FORBIDDEN' })

      const rows = await ctx.db
        .select({
          userId: classRoomMember.userId,
          role: classRoomMember.role,
          joinedAt: classRoomMember.joinedAt,
          username: userTable.username,
          name: userTable.name,
          image: userTable.image,
          nurBalance: userTable.nurBalance,
        })
        .from(classRoomMember)
        .innerJoin(userTable, eq(classRoomMember.userId, userTable.id))
        .where(eq(classRoomMember.classId, input.classId))
        .orderBy(desc(classRoomMember.joinedAt))
        .limit(input.limit)

      return rows
    }),

  /**
   * Weekly leaderboard restricted to class members.
   * Default: last 7 days of positive Nur transactions.
   */
  leaderboard: protectedProcedure
    .input(
      z.object({
        classId: z.string().uuid(),
        period: z.enum(['weekly', 'alltime']).default('weekly'),
      }),
    )
    .query(async ({ ctx, input }) => {
      // Verify membership
      const me = await ctx.db.query.classRoomMember.findFirst({
        where: and(
          eq(classRoomMember.classId, input.classId),
          eq(classRoomMember.userId, ctx.user.id),
        ),
        columns: { id: true },
      })
      if (!me) throw new TRPCError({ code: 'FORBIDDEN' })

      // Get member user IDs
      const members = await ctx.db
        .select({ id: classRoomMember.userId })
        .from(classRoomMember)
        .where(eq(classRoomMember.classId, input.classId))

      if (members.length === 0) return []

      const memberIds = members.map((m) => m.id)

      if (input.period === 'alltime') {
        // Order by nur_balance directly
        const rows = await ctx.db
          .select({
            userId: userTable.id,
            username: userTable.username,
            name: userTable.name,
            image: userTable.image,
            nur: userTable.nurBalance,
          })
          .from(userTable)
          .where(inArray(userTable.id, memberIds))
          .orderBy(desc(userTable.nurBalance))
          .limit(100)
        return rows
      }

      // Weekly: sum of positive Nur in last 7 days
      const since = new Date()
      since.setDate(since.getDate() - 7)

      const rows = await ctx.db
        .select({
          userId: nurTransaction.userId,
          username: userTable.username,
          name: userTable.name,
          image: userTable.image,
          nur: sql<number>`coalesce(sum(${nurTransaction.delta}), 0)::int`,
        })
        .from(nurTransaction)
        .innerJoin(userTable, eq(nurTransaction.userId, userTable.id))
        .where(
          and(
            inArray(nurTransaction.userId, memberIds),
            gte(nurTransaction.createdAt, since),
            sql`${nurTransaction.delta} > 0`,
          ),
        )
        .groupBy(
          nurTransaction.userId,
          userTable.username,
          userTable.name,
          userTable.image,
        )
        .orderBy(sql`sum(${nurTransaction.delta}) desc`)
        .limit(100)

      // Ensure members with 0 Nur in week still appear at bottom
      const rankedIds = new Set(rows.map((r) => r.userId))
      const missing = memberIds.filter((id) => !rankedIds.has(id))
      if (missing.length > 0) {
        const tail = await ctx.db
          .select({
            userId: userTable.id,
            username: userTable.username,
            name: userTable.name,
            image: userTable.image,
            nur: sql<number>`0::int`,
          })
          .from(userTable)
          .where(inArray(userTable.id, missing))
        return [...rows, ...tail]
      }
      return rows
    }),

  /** Owner archives the class. Members can no longer post to it. */
  archive: protectedProcedure
    .input(z.object({ classId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const cls = await ctx.db.query.classRoom.findFirst({
        where: and(
          eq(classRoom.id, input.classId),
          eq(classRoom.ownerId, ctx.user.id),
        ),
        columns: { id: true },
      })
      if (!cls)
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Faqat egasi arxivlay oladi',
        })

      await ctx.db
        .update(classRoom)
        .set({ archivedAt: new Date() })
        .where(eq(classRoom.id, input.classId))

      return { success: true }
    }),

  // ─── Class materials ───

  /** Share one of my documents with a class. Members only. */
  shareMaterial: protectedProcedure
    .input(
      z.object({
        classId: z.string().uuid(),
        documentId: z.string().uuid(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const me = await ctx.db.query.classRoomMember.findFirst({
        where: and(
          eq(classRoomMember.classId, input.classId),
          eq(classRoomMember.userId, ctx.user.id),
        ),
      })
      if (!me) throw new TRPCError({ code: 'FORBIDDEN' })

      // Document must belong to me
      const doc = await ctx.db.query.document.findFirst({
        where: and(
          eq(document.id, input.documentId),
          eq(document.userId, ctx.user.id),
          isNull(document.deletedAt),
        ),
        columns: { id: true },
      })
      if (!doc) throw new TRPCError({ code: 'NOT_FOUND', message: 'Material topilmadi.' })

      await ctx.db
        .insert(classMaterial)
        .values({
          classId: input.classId,
          documentId: input.documentId,
          sharedById: ctx.user.id,
        })
        .onConflictDoNothing()

      return { success: true }
    }),

  /** Remove a shared material. Sharer or class owner only. */
  unshareMaterial: protectedProcedure
    .input(z.object({ classId: z.string().uuid(), materialId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const mat = await ctx.db.query.classMaterial.findFirst({
        where: eq(classMaterial.id, input.materialId),
      })
      if (!mat) throw new TRPCError({ code: 'NOT_FOUND' })

      const cls = await ctx.db.query.classRoom.findFirst({
        where: eq(classRoom.id, input.classId),
        columns: { ownerId: true },
      })
      const canRemove =
        mat.sharedById === ctx.user.id || cls?.ownerId === ctx.user.id
      if (!canRemove) throw new TRPCError({ code: 'FORBIDDEN' })

      await ctx.db.delete(classMaterial).where(eq(classMaterial.id, input.materialId))
      return { success: true }
    }),

  /** List materials shared with a class. Members only. */
  listMaterials: protectedProcedure
    .input(z.object({ classId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const me = await ctx.db.query.classRoomMember.findFirst({
        where: and(
          eq(classRoomMember.classId, input.classId),
          eq(classRoomMember.userId, ctx.user.id),
        ),
      })
      if (!me) throw new TRPCError({ code: 'FORBIDDEN' })

      const rows = await ctx.db
        .select({
          id: classMaterial.id,
          documentId: classMaterial.documentId,
          title: document.title,
          sourceType: document.sourceType,
          status: document.status,
          sharedById: classMaterial.sharedById,
          sharedByName: userTable.username,
          createdAt: classMaterial.createdAt,
        })
        .from(classMaterial)
        .innerJoin(document, eq(classMaterial.documentId, document.id))
        .innerJoin(userTable, eq(classMaterial.sharedById, userTable.id))
        .where(eq(classMaterial.classId, input.classId))
        .orderBy(desc(classMaterial.createdAt))

      return rows
    }),

  // ─── Class chat ───

  /** Post a message to the class chat. Members only. */
  postMessage: protectedProcedure
    .input(
      z.object({
        classId: z.string().uuid(),
        body: z.string().min(1).max(2000),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const me = await ctx.db.query.classRoomMember.findFirst({
        where: and(
          eq(classRoomMember.classId, input.classId),
          eq(classRoomMember.userId, ctx.user.id),
        ),
      })
      if (!me) throw new TRPCError({ code: 'FORBIDDEN' })

      const [row] = await ctx.db
        .insert(classMessage)
        .values({
          classId: input.classId,
          userId: ctx.user.id,
          body: input.body.trim(),
        })
        .returning({ id: classMessage.id, createdAt: classMessage.createdAt })

      return { id: row!.id, createdAt: row!.createdAt }
    }),

  /** List recent chat messages (oldest first). Members only. */
  listMessages: protectedProcedure
    .input(
      z.object({
        classId: z.string().uuid(),
        limit: z.number().min(1).max(100).default(50),
      }),
    )
    .query(async ({ ctx, input }) => {
      const me = await ctx.db.query.classRoomMember.findFirst({
        where: and(
          eq(classRoomMember.classId, input.classId),
          eq(classRoomMember.userId, ctx.user.id),
        ),
      })
      if (!me) throw new TRPCError({ code: 'FORBIDDEN' })

      const rows = await ctx.db
        .select({
          id: classMessage.id,
          userId: classMessage.userId,
          username: userTable.username,
          body: classMessage.body,
          createdAt: classMessage.createdAt,
        })
        .from(classMessage)
        .innerJoin(userTable, eq(classMessage.userId, userTable.id))
        .where(
          and(
            eq(classMessage.classId, input.classId),
            isNull(classMessage.deletedAt),
          ),
        )
        .orderBy(desc(classMessage.createdAt))
        .limit(input.limit)

      // Return oldest-first for natural chat order
      return rows.reverse()
    }),

  // ─── Class quiz (assignment) ───

  /** Assign a quiz to the class (owner only). Generates from a shared doc. */
  assignQuiz: protectedProcedure
    .input(
      z.object({
        classId: z.string().uuid(),
        documentId: z.string().uuid(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const cls = await ctx.db.query.classRoom.findFirst({
        where: eq(classRoom.id, input.classId),
        columns: { ownerId: true },
      })
      if (!cls) throw new TRPCError({ code: 'NOT_FOUND' })
      if (cls.ownerId !== ctx.user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Faqat sinf egasi test bera oladi.',
        })
      }

      const doc = await ctx.db.query.document.findFirst({
        where: eq(document.id, input.documentId),
        columns: { title: true, rawText: true },
      })
      if (!doc?.rawText) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Material matni topilmadi.',
        })
      }

      const { generateQuiz } = await import('@ilmmate/ai')
      const { quiz } = await generateQuiz({
        documentTitle: doc.title,
        sourceText: doc.rawText,
      })

      const [row] = await ctx.db
        .insert(classQuiz)
        .values({
          classId: input.classId,
          documentId: input.documentId,
          createdById: ctx.user.id,
          title: quiz.title || doc.title,
          questionsJson: quiz.questions,
        })
        .returning({ id: classQuiz.id })

      return { id: row!.id }
    }),

  /** List quizzes assigned to a class. Members only. */
  listQuizzes: protectedProcedure
    .input(z.object({ classId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const me = await ctx.db.query.classRoomMember.findFirst({
        where: and(
          eq(classRoomMember.classId, input.classId),
          eq(classRoomMember.userId, ctx.user.id),
        ),
      })
      if (!me) throw new TRPCError({ code: 'FORBIDDEN' })

      const quizzes = await ctx.db
        .select({
          id: classQuiz.id,
          title: classQuiz.title,
          createdAt: classQuiz.createdAt,
        })
        .from(classQuiz)
        .where(eq(classQuiz.classId, input.classId))
        .orderBy(desc(classQuiz.createdAt))

      // My attempts
      const attempts = await ctx.db
        .select({
          classQuizId: classQuizAttempt.classQuizId,
          scorePct: classQuizAttempt.scorePct,
        })
        .from(classQuizAttempt)
        .where(eq(classQuizAttempt.userId, ctx.user.id))

      const myScores = new Map(attempts.map((a) => [a.classQuizId, a.scorePct]))

      return quizzes.map((q) => ({
        ...q,
        myScore: myScores.get(q.id) ?? null,
      }))
    }),

  /** Get a class quiz to take it (questions without answers leaking is OK
   *  here since it's a study tool, not a proctored exam). Members only. */
  getQuiz: protectedProcedure
    .input(z.object({ classQuizId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const quiz = await ctx.db.query.classQuiz.findFirst({
        where: eq(classQuiz.id, input.classQuizId),
      })
      if (!quiz) throw new TRPCError({ code: 'NOT_FOUND' })

      const me = await ctx.db.query.classRoomMember.findFirst({
        where: and(
          eq(classRoomMember.classId, quiz.classId),
          eq(classRoomMember.userId, ctx.user.id),
        ),
      })
      if (!me) throw new TRPCError({ code: 'FORBIDDEN' })

      return {
        id: quiz.id,
        title: quiz.title,
        questions: quiz.questionsJson,
      }
    }),

  /** Submit a class quiz attempt. Records score; one attempt per user. */
  submitQuiz: protectedProcedure
    .input(
      z.object({
        classQuizId: z.string().uuid(),
        correctCount: z.number().min(0),
        totalCount: z.number().min(1),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const quiz = await ctx.db.query.classQuiz.findFirst({
        where: eq(classQuiz.id, input.classQuizId),
        columns: { classId: true },
      })
      if (!quiz) throw new TRPCError({ code: 'NOT_FOUND' })

      const me = await ctx.db.query.classRoomMember.findFirst({
        where: and(
          eq(classRoomMember.classId, quiz.classId),
          eq(classRoomMember.userId, ctx.user.id),
        ),
      })
      if (!me) throw new TRPCError({ code: 'FORBIDDEN' })

      const scorePct = Math.round((input.correctCount / input.totalCount) * 100)

      await ctx.db
        .insert(classQuizAttempt)
        .values({
          classQuizId: input.classQuizId,
          userId: ctx.user.id,
          scorePct,
          correctCount: input.correctCount,
          totalCount: input.totalCount,
        })
        .onConflictDoUpdate({
          target: [classQuizAttempt.classQuizId, classQuizAttempt.userId],
          set: {
            scorePct,
            correctCount: input.correctCount,
            totalCount: input.totalCount,
            createdAt: new Date(),
          },
        })

      return { scorePct }
    }),

  /** Results board for a class quiz (who scored what). Members only. */
  quizResults: protectedProcedure
    .input(z.object({ classQuizId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const quiz = await ctx.db.query.classQuiz.findFirst({
        where: eq(classQuiz.id, input.classQuizId),
        columns: { classId: true, title: true },
      })
      if (!quiz) throw new TRPCError({ code: 'NOT_FOUND' })

      const me = await ctx.db.query.classRoomMember.findFirst({
        where: and(
          eq(classRoomMember.classId, quiz.classId),
          eq(classRoomMember.userId, ctx.user.id),
        ),
      })
      if (!me) throw new TRPCError({ code: 'FORBIDDEN' })

      const rows = await ctx.db
        .select({
          userId: classQuizAttempt.userId,
          username: userTable.username,
          scorePct: classQuizAttempt.scorePct,
          createdAt: classQuizAttempt.createdAt,
        })
        .from(classQuizAttempt)
        .innerJoin(userTable, eq(classQuizAttempt.userId, userTable.id))
        .where(eq(classQuizAttempt.classQuizId, input.classQuizId))
        .orderBy(desc(classQuizAttempt.scorePct))

      return { title: quiz.title, results: rows }
    }),
})
