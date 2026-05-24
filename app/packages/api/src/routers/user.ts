/**
 * User router — profile fields and onboarding completion.
 */

import { z } from 'zod'
import { eq } from '@ilmmate/db'
import { user as userTable } from '@ilmmate/db/schema'
import { router, protectedProcedure } from '../trpc'

const subjectSchema = z.enum(['it', 'econ', 'lang', 'sci', 'hum', 'math'])
const roleSchema = z.enum(['student', 'university', 'teacher', 'other'])
const genderSchema = z.enum(['male', 'female', 'prefer_not_say'])
const goalSchema = z.enum(['exam', 'growth', 'curiosity', 'other'])
const referralSchema = z.enum(['instagram', 'telegram', 'friend', 'google', 'other'])

export const userRouter = router({
  /**
   * Compact profile of the current user. Used across the app for
   * navigation (sidebar avatar/name), topbar (streak), and feature
   * gating (level, learning style).
   *
   * If you need the full row including timestamps and tier metadata,
   * use `auth.me` instead.
   */
  me: protectedProcedure.query(async ({ ctx }) => {
    const row = await ctx.db.query.user.findFirst({
      where: eq(userTable.id, ctx.user.id),
      columns: {
        id: true,
        username: true,
        name: true,
        image: true,
        nurBalance: true,
        currentStreak: true,
        longestStreak: true,
        lastStreakDay: true,
        primarySubject: true,
        learningStyleJson: true,
        city: true,
      },
    })

    if (!row) {
      throw new Error('User not found')
    }

    // Check whether streak is still alive (last day was today or yesterday).
    const today = new Date()
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`
    const isAlive =
      row.lastStreakDay === todayStr || row.lastStreakDay === yesterdayStr

    return {
      id: row.id,
      username: row.username,
      name: row.name,
      image: row.image,
      nurBalance: row.nurBalance ?? 0,
      currentStreak: isAlive ? (row.currentStreak ?? 0) : 0,
      longestStreak: row.longestStreak ?? 0,
      primarySubject: row.primarySubject,
      learningStyleJson: row.learningStyleJson,
      city: row.city ?? null,
    }
  }),

  /** Set the user's primary subject (drives aura color). */
  setPrimarySubject: protectedProcedure
    .input(z.object({ subject: subjectSchema }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .update(userTable)
        .set({ primarySubject: input.subject, updatedAt: new Date() })
        .where(eq(userTable.id, ctx.user.id))
      return { success: true }
    }),

  /**
   * Save demographic info from onboarding. All fields optional —
   * users can skip the whole step.
   */
  updateProfile: protectedProcedure
    .input(
      z.object({
        age: z.number().int().min(8).max(99).optional(),
        role: roleSchema.optional(),
        grade: z.string().max(8).optional(),
        gender: genderSchema.optional(),
        city: z.string().max(64).optional(),
        goal: goalSchema.optional(),
        referralSource: referralSchema.optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .update(userTable)
        .set({
          age: input.age ?? undefined,
          role: input.role ?? undefined,
          grade: input.grade ?? undefined,
          gender: input.gender ?? undefined,
          city: input.city ?? undefined,
          goal: input.goal ?? undefined,
          referralSource: input.referralSource ?? undefined,
          updatedAt: new Date(),
        })
        .where(eq(userTable.id, ctx.user.id))
      return { success: true }
    }),

  /** Mark onboarding as complete. Touches last_active_at. */
  completeOnboarding: protectedProcedure
    .input(
      z.object({
        primarySubject: subjectSchema.optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .update(userTable)
        .set({
          primarySubject: input.primarySubject ?? undefined,
          lastActiveAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(userTable.id, ctx.user.id))
      return { success: true }
    }),
})
