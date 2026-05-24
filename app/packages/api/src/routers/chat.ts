/**
 * Chat router — conversational AI study companion.
 *
 * Two modes (same endpoints):
 *   - Material chat: documentId set → AI grounded in that document's text.
 *   - Global companion: documentId null → general study tutor.
 *
 * History is persisted (chat_conversation + chat_message). A daily cap
 * protects against runaway API cost.
 *
 * Endpoints:
 *   - getOrCreateConversation({ documentId? }) → conversation + messages
 *   - listConversations() → recent conversations (for the companion page)
 *   - sendMessage({ conversationId, content }) → appends user msg, returns AI reply
 *   - clearConversation({ conversationId }) → deletes all messages
 */

import { z } from 'zod'
import { TRPCError } from '@trpc/server'
import { and, desc, eq, sql, gte } from '@ilmmate/db'
import {
  chatConversation,
  chatMessage,
  document,
} from '@ilmmate/db/schema'
import { chatReply, type ChatTurn } from '@ilmmate/ai'
import { router, protectedProcedure } from '../trpc'

const MESSAGE_MAX = 4000
const DAILY_CHAT_CAP = 100 // user messages per day
const HISTORY_LIMIT = 20 // turns sent to the model as context

/** Count today's user chat messages for spam/cost protection. */
async function checkDailyCap(
  db: typeof import('@ilmmate/db').db,
  userId: string,
): Promise<void> {
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)

  const row = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(chatMessage)
    .innerJoin(
      chatConversation,
      eq(chatMessage.conversationId, chatConversation.id),
    )
    .where(
      and(
        eq(chatConversation.userId, userId),
        eq(chatMessage.role, 'user'),
        gte(chatMessage.createdAt, startOfDay),
      ),
    )

  const count = row[0]?.count ?? 0
  if (count >= DAILY_CHAT_CAP) {
    throw new TRPCError({
      code: 'TOO_MANY_REQUESTS',
      message: `Bugun ${DAILY_CHAT_CAP} ta xabar yuborildi. Ertaga davom eting.`,
    })
  }
}

export const chatRouter = router({
  /**
   * Get the conversation for a document (or the global one), creating it if
   * needed. Returns the conversation and its messages (oldest first).
   */
  getOrCreateConversation: protectedProcedure
    .input(z.object({ documentId: z.string().uuid().optional() }))
    .mutation(async ({ ctx, input }) => {
      const docId = input.documentId ?? null

      // If material chat, verify the document belongs to the user.
      if (docId) {
        const doc = await ctx.db.query.document.findFirst({
          where: and(eq(document.id, docId), eq(document.userId, ctx.user.id)),
          columns: { id: true },
        })
        if (!doc) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Material topilmadi.' })
        }
      }

      // Find existing conversation
      let conv = await ctx.db.query.chatConversation.findFirst({
        where: docId
          ? and(
              eq(chatConversation.userId, ctx.user.id),
              eq(chatConversation.documentId, docId),
            )
          : and(
              eq(chatConversation.userId, ctx.user.id),
              sql`${chatConversation.documentId} is null`,
            ),
        orderBy: desc(chatConversation.updatedAt),
      })

      if (!conv) {
        const inserted = await ctx.db
          .insert(chatConversation)
          .values({ userId: ctx.user.id, documentId: docId })
          .returning()
        conv = inserted[0]
      }

      const messages = await ctx.db.query.chatMessage.findMany({
        where: eq(chatMessage.conversationId, conv!.id),
        orderBy: chatMessage.createdAt,
      })

      return {
        conversation: { id: conv!.id, documentId: conv!.documentId, title: conv!.title },
        messages: messages.map((m) => ({
          id: m.id,
          role: m.role as 'user' | 'assistant',
          content: m.content,
          createdAt: m.createdAt,
        })),
      }
    }),

  /** List recent conversations (for the global companion page). */
  listConversations: protectedProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.query.chatConversation.findMany({
      where: eq(chatConversation.userId, ctx.user.id),
      orderBy: desc(chatConversation.updatedAt),
      limit: 50,
    })
    return rows.map((c) => ({
      id: c.id,
      documentId: c.documentId,
      title: c.title,
      updatedAt: c.updatedAt,
    }))
  }),

  /**
   * Send a message and get the AI reply. Persists both the user message and
   * the assistant reply.
   */
  sendMessage: protectedProcedure
    .input(
      z.object({
        conversationId: z.string().uuid(),
        content: z.string().min(1).max(MESSAGE_MAX),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await checkDailyCap(ctx.db, ctx.user.id)

      // Load conversation, verify ownership
      const conv = await ctx.db.query.chatConversation.findFirst({
        where: and(
          eq(chatConversation.id, input.conversationId),
          eq(chatConversation.userId, ctx.user.id),
        ),
      })
      if (!conv) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Suhbat topilmadi.' })
      }

      // Load material context if this is a material chat
      let context: string | undefined
      if (conv.documentId) {
        const doc = await ctx.db.query.document.findFirst({
          where: eq(document.id, conv.documentId),
          columns: { rawText: true },
        })
        context = doc?.rawText ?? undefined
      }

      // Load recent history (oldest first)
      const prior = await ctx.db.query.chatMessage.findMany({
        where: eq(chatMessage.conversationId, conv.id),
        orderBy: desc(chatMessage.createdAt),
        limit: HISTORY_LIMIT,
      })
      const history: ChatTurn[] = prior
        .reverse()
        .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }))

      // Persist the user message
      await ctx.db.insert(chatMessage).values({
        conversationId: conv.id,
        role: 'user',
        content: input.content,
      })

      // Set title from first message if empty
      if (!conv.title) {
        const title = input.content.slice(0, 60)
        await ctx.db
          .update(chatConversation)
          .set({ title })
          .where(eq(chatConversation.id, conv.id))
      }

      // Call the AI
      let reply: string
      try {
        const res = await chatReply({ history, message: input.content, context })
        reply = res.text
      } catch (err) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: "AI javob bera olmadi. Birozdan keyin urinib ko'ring.",
        })
      }

      // Persist the assistant reply + bump conversation updatedAt
      const insertedReply = await ctx.db
        .insert(chatMessage)
        .values({ conversationId: conv.id, role: 'assistant', content: reply })
        .returning()

      await ctx.db
        .update(chatConversation)
        .set({ updatedAt: new Date() })
        .where(eq(chatConversation.id, conv.id))

      return {
        reply: {
          id: insertedReply[0]!.id,
          role: 'assistant' as const,
          content: reply,
          createdAt: insertedReply[0]!.createdAt,
        },
      }
    }),

  /** Delete all messages in a conversation (keeps the conversation row). */
  clearConversation: protectedProcedure
    .input(z.object({ conversationId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const conv = await ctx.db.query.chatConversation.findFirst({
        where: and(
          eq(chatConversation.id, input.conversationId),
          eq(chatConversation.userId, ctx.user.id),
        ),
        columns: { id: true },
      })
      if (!conv) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Suhbat topilmadi.' })
      }
      await ctx.db
        .delete(chatMessage)
        .where(eq(chatMessage.conversationId, conv.id))
      await ctx.db
        .update(chatConversation)
        .set({ title: null, updatedAt: new Date() })
        .where(eq(chatConversation.id, conv.id))
      return { ok: true }
    }),
})
