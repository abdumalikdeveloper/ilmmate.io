/**
 * Gamification schema — Nur (light) ledger, streaks, badges.
 *
 * Nur is an append-only ledger. `user.nurBalance` is a denormalized cache
 * (incremented atomically with each transaction) — but the ledger is the
 * source of truth.
 */

import {
  pgTable,
  text,
  integer,
  varchar,
  timestamp,
  index,
  uuid,
  date,
  primaryKey,
} from 'drizzle-orm/pg-core'
import { user } from './auth'

// ─── Nur transactions (append-only ledger) ───
export const nurTransaction = pgTable(
  'nur_transaction',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),

    /** Signed delta — positive = earned, negative = spent (future). */
    delta: integer('delta').notNull(),

    /** Reason key: 'daily_login' | 'flashcard_due' | 'quiz_pass' | 'streak_bonus' | 'mistake_resolved' | 'badge_unlock' | etc. */
    reason: varchar('reason', { length: 32 }).notNull(),

    /** Type of referenced entity, for joining back to source. */
    refType: varchar('ref_type', { length: 32 }),
    /** Reference UUID — flashcard.id, quiz_attempt.id, etc. */
    refId: text('ref_id'),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userTimeIdx: index('nur_transaction_user_time_idx').on(table.userId, table.createdAt),
    /** For "did this user already get Nur for this card today" lookups. */
    userRefIdx: index('nur_transaction_user_ref_idx').on(
      table.userId,
      table.refType,
      table.refId,
    ),
  }),
)

// ─── Streaks ───
//
// One row per user. Updated daily by a cron job (or on user activity).
export const streak = pgTable('streak', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),

  currentDays: integer('current_days').notNull().default(0),
  longestDays: integer('longest_days').notNull().default(0),

  /** Last day the user was active. Used to decide if streak continues or breaks. */
  lastActiveDate: date('last_active_date'),

  /** How many "streak freeze" tokens the user has (saves from break). */
  freezeCount: integer('freeze_count').notNull().default(0),

  /** When did the current streak start? Useful for badges. */
  streakStartedAt: timestamp('streak_started_at', { withTimezone: true }),

  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// ─── Badges (catalog) ───
export const badge = pgTable('badge', {
  id: varchar('id', { length: 64 }).primaryKey(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  /** Visual identifier for the UI (mapped to an icon component). */
  iconKey: varchar('icon_key', { length: 32 }).notNull(),
  /** Order in the badge wall display. */
  sortOrder: integer('sort_order').notNull().default(0),
  /** When unlocked, how much Nur is awarded. */
  nurReward: integer('nur_reward').notNull().default(0),
  /** Difficulty: 'bronze' | 'silver' | 'gold' | 'legendary' */
  tier: varchar('tier', { length: 16 }).notNull().default('bronze'),
})

// ─── User-badge join (one row per user-badge pair) ───
export const userBadge = pgTable(
  'user_badge',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    badgeId: varchar('badge_id', { length: 64 })
      .notNull()
      .references(() => badge.id, { onDelete: 'cascade' }),
    unlockedAt: timestamp('unlocked_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.userId, table.badgeId] }),
    userIdx: index('user_badge_user_idx').on(table.userId, table.unlockedAt),
  }),
)

// ─── Nur milestones (one-time rewards) ───
//
// Tracks one-time bonuses so we don't pay them twice. E.g. user reaches
// 7-day streak → bonus, breaks streak, hits 7 days again → no second payout.
//
// Milestone keys are stable strings:
//   'streak_7', 'streak_30', 'streak_100'
//   'vark_completed'
//   'level_2', 'level_3', ... 'level_9' (future — for level-up bonuses if added)
export const nurMilestone = pgTable(
  'nur_milestone',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    milestoneKey: varchar('milestone_key', { length: 32 }).notNull(),
    unlockedAt: timestamp('unlocked_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.userId, table.milestoneKey] }),
  }),
)

// ─── Referrals ───
//
// One user invites another. The referrer gets +100 Nur ONLY when the
// invited user becomes "active" (uploads 1 material + reviews 5 cards).
// This protects against fake-signup spam.
//
// Flow:
//   1. Inviter clicks "Invite friend" → server creates a `referral_code` row
//   2. Friend signs up with `?ref=CODE` → server creates `referral` row (pending)
//   3. Friend uploads material + reviews 5 cards → server flips referral to 'qualified', awards Nur
export const referralCode = pgTable(
  'referral_code',
  {
    code: varchar('code', { length: 12 }).primaryKey(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    /** Optional expiry — null means perpetual. */
    expiresAt: timestamp('expires_at', { withTimezone: true }),
  },
  (table) => ({
    ownerIdx: index('referral_code_owner_idx').on(table.ownerId),
  }),
)

export const referral = pgTable(
  'referral',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    inviterId: text('inviter_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    inviteeId: text('invitee_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    code: varchar('code', { length: 12 }).notNull(),
    /** Status: 'pending' (signed up, not active yet) | 'qualified' (active, bonus paid) */
    status: varchar('status', { length: 16 }).notNull().default('pending'),
    /** When did the friend sign up. */
    signedUpAt: timestamp('signed_up_at', { withTimezone: true }).notNull().defaultNow(),
    /** When did the friend become active (and the bonus paid). */
    qualifiedAt: timestamp('qualified_at', { withTimezone: true }),
  },
  (table) => ({
    inviterIdx: index('referral_inviter_idx').on(table.inviterId, table.status),
    /** One person can only be referred once. */
    inviteeIdx: index('referral_invitee_idx').on(table.inviteeId),
  }),
)
