/**
 * Notification router — in-app notifications (bell dropdown).
 *
 * Endpoints:
 *   - list({ limit }) — recent notifications, newest first
 *   - unreadCount() — number of unread notifications
 *   - markRead({ id }) — mark one read
 *   - markAllRead() — mark all read
 */

import { z } from 'zod'
import { and, desc, eq, isNull, sql } from '@ilmmate/db'
import { notification } from '@ilmmate/db/schema'
import { router, protectedProcedure } from '../trpc'

export const notificationRouter = router({
  list: protectedProcedure
    .input(z.object({ limit: z.number().min(1).max(50).default(20) }).optional())
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db.query.notification.findMany({
        where: eq(notification.userId, ctx.user.id),
        orderBy: desc(notification.createdAt),
        limit: input?.limit ?? 20,
      })
      return rows.map((n) => ({
        id: n.id,
        type: n.type,
        message: n.message,
        link: n.link,
        readAt: n.readAt,
        createdAt: n.createdAt,
      }))
    }),

  unreadCount: protectedProcedure.query(async ({ ctx }) => {
    const row = await ctx.db
      .select({ count: sql<number>`count(*)::int` })
      .from(notification)
      .where(
        and(
          eq(notification.userId, ctx.user.id),
          isNull(notification.readAt),
        ),
      )
    return row[0]?.count ?? 0
  }),

  markRead: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .update(notification)
        .set({ readAt: new Date() })
        .where(
          and(
            eq(notification.id, input.id),
            eq(notification.userId, ctx.user.id),
          ),
        )
      return { ok: true }
    }),

  markAllRead: protectedProcedure.mutation(async ({ ctx }) => {
    await ctx.db
      .update(notification)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(notification.userId, ctx.user.id),
          isNull(notification.readAt),
        ),
      )
    return { ok: true }
  }),
})
