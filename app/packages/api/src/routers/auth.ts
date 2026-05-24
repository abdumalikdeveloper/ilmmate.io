/**
 * Auth router — session-derived data and profile mutations.
 *
 * The actual sign-up/sign-in/sign-out flows happen via Better-Auth's HTTP
 * endpoints (`/api/auth/sign-up/email`, etc.), called by the React client.
 * This router covers what tRPC handles best: structured queries and
 * server-side validation for profile changes.
 */

import { z } from 'zod'
import { TRPCError } from '@trpc/server'
import { eq, and, ne } from '@ilmmate/db'
import { user as userTable } from '@ilmmate/db/schema'
import { router, publicProcedure, protectedProcedure } from '../trpc'

const usernameSchema = z
  .string()
  .min(3, "Foydalanuvchi nomi kamida 3 ta belgi bo'lsin")
  .max(20, "Foydalanuvchi nomi 20 ta belgidan oshmasin")
  .regex(/^[a-zA-Z0-9_]+$/, "Faqat harf, raqam va pastki chiziq (_) ruxsat etiladi")

export const authRouter = router({
  /** Current session's user profile (full row). */
  me: protectedProcedure.query(async ({ ctx }) => {
    const row = await ctx.db.query.user.findFirst({
      where: eq(userTable.id, ctx.user.id),
      columns: {
        id: true,
        email: true,
        emailVerified: true,
        name: true,
        username: true,
        image: true,
        learningStyleJson: true,
        primarySubject: true,
        tier: true,
        tierExpiresAt: true,
        nurBalance: true,
        age: true,
        role: true,
        grade: true,
        gender: true,
        city: true,
        goal: true,
        referralSource: true,
        createdAt: true,
      },
    })

    if (!row) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Foydalanuvchi topilmadi' })
    }
    return row
  }),

  /** Check if a username is available. Public — used by signup form. */
  checkUsernameAvailable: publicProcedure
    .input(z.object({ username: usernameSchema }))
    .query(async ({ ctx, input }) => {
      const existing = await ctx.db.query.user.findFirst({
        where: eq(userTable.username, input.username),
        columns: { id: true },
      })
      return { available: !existing }
    }),

  /** Change the current user's username. */
  updateUsername: protectedProcedure
    .input(z.object({ username: usernameSchema }))
    .mutation(async ({ ctx, input }) => {
      // Re-check availability inside the transaction window
      const taken = await ctx.db.query.user.findFirst({
        where: and(eq(userTable.username, input.username), ne(userTable.id, ctx.user.id)),
        columns: { id: true },
      })
      if (taken) {
        throw new TRPCError({ code: 'CONFLICT', message: 'Bu nom band' })
      }

      await ctx.db
        .update(userTable)
        .set({ username: input.username, updatedAt: new Date() })
        .where(eq(userTable.id, ctx.user.id))

      return { success: true }
    }),
})
