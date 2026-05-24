/**
 * Telegram bot auth schema.
 *
 * Three tables support a bot-issued OTP login flow:
 *
 *  1. `telegram_login_request` — a short-lived ticket created when the
 *     user clicks "Telegram orqali kirish". Holds a random `code` that
 *     the bot will display to the user once they /start it. The web
 *     page polls this row for `verifiedUserId`; once present, we issue
 *     a session and the row is consumed.
 *
 *  2. `telegram_account` — long-lived mapping from a Telegram user_id
 *     to our `user.id`. Created on first verified /start. Subsequent
 *     logins reuse this row to find the user immediately.
 *
 *  3. (Reused) `account` table from Better-Auth stays untouched —
 *     telegram identities don't fit Better-Auth's OAuth-shaped account
 *     model cleanly, so we keep a parallel table.
 *
 * Tickets expire after 10 minutes. Codes are 6 digits, randomly chosen
 * but checked for uniqueness among live tickets to prevent collisions.
 */

import {
  pgTable,
  text,
  varchar,
  timestamp,
  bigint,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { user } from './auth'

// ─── Login request (short-lived) ───
export const telegramLoginRequest = pgTable(
  'telegram_login_request',
  {
    id: text('id').primaryKey(),
    // The 6-digit code the bot shows the user
    code: varchar('code', { length: 6 }).notNull(),
    // Once the user starts the bot and we verify them, this is set
    verifiedUserId: text('verified_user_id').references(() => user.id, {
      onDelete: 'cascade',
    }),
    // Timestamps
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
  },
  (table) => ({
    codeIdx: uniqueIndex('telegram_login_request_code_idx').on(table.code),
    expiresIdx: index('telegram_login_request_expires_idx').on(table.expiresAt),
  }),
)

// ─── Telegram → user mapping (long-lived) ───
export const telegramAccount = pgTable(
  'telegram_account',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    // Telegram user.id is int64
    telegramId: bigint('telegram_id', { mode: 'bigint' }).notNull(),
    telegramUsername: varchar('telegram_username', { length: 64 }),
    firstName: varchar('first_name', { length: 128 }),
    lastName: varchar('last_name', { length: 128 }),
    photoUrl: text('photo_url'),
    languageCode: varchar('language_code', { length: 8 }),
    linkedAt: timestamp('linked_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }),
  },
  (table) => ({
    telegramIdx: uniqueIndex('telegram_account_tg_id_idx').on(table.telegramId),
    userIdx: index('telegram_account_user_idx').on(table.userId),
  }),
)

export type TelegramLoginRequest = typeof telegramLoginRequest.$inferSelect
export type TelegramAccount = typeof telegramAccount.$inferSelect

// ─── Pending material capture ───
// When a linked user sends text or a file to the bot, we stash it here and
// ask "add to materials?". On confirm, we create the document and delete the
// pending row. One pending row per Telegram user (latest wins).
export const telegramPendingCapture = pgTable(
  'telegram_pending_capture',
  {
    id: text('id').primaryKey(),
    telegramId: bigint('telegram_id', { mode: 'bigint' }).notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    /** 'text' | 'file' */
    kind: varchar('kind', { length: 8 }).notNull(),
    /** For text: the content. For file: a short caption/title. */
    title: text('title').notNull(),
    /** For text captures: the raw text. Null for files. */
    rawText: text('raw_text'),
    /** For file captures: Telegram file_id to download on confirm. */
    fileId: text('file_id'),
    /** Original file name (files only). */
    fileName: text('file_name'),
    /** MIME type (files only). */
    mimeType: varchar('mime_type', { length: 128 }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    tgIdx: uniqueIndex('telegram_pending_tg_idx').on(table.telegramId),
  }),
)

export type TelegramPendingCapture = typeof telegramPendingCapture.$inferSelect

// ─── Feedback thread mapping ───
// When a user sends /fikr, we forward it to the admin chat and remember which
// admin message corresponds to which user. When the admin REPLIES to that
// forwarded message, we look up the original sender and relay the reply.
export const telegramFeedback = pgTable(
  'telegram_feedback',
  {
    id: text('id').primaryKey(),
    /** The message_id of the forwarded message in the admin chat. */
    adminMessageId: bigint('admin_message_id', { mode: 'number' }).notNull(),
    /** The original sender's Telegram id (where the reply should go). */
    fromTelegramId: bigint('from_telegram_id', { mode: 'bigint' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    adminMsgIdx: uniqueIndex('telegram_feedback_admin_msg_idx').on(
      table.adminMessageId,
    ),
  }),
)

export type TelegramFeedback = typeof telegramFeedback.$inferSelect
