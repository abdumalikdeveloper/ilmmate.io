/**
 * Better-Auth schema.
 *
 * These tables are required by Better-Auth and follow its exact conventions:
 *  - Table names are singular (`user`, `session`, `account`, `verification`)
 *  - Better-Auth manages their writes; we read them for joins
 *
 * Custom user fields are colocated here (learning_style_json, primary_subject,
 * etc.) so the user table doesn't fan out across files.
 *
 * Reference: https://better-auth.com/docs/concepts/database
 */

import { sql } from 'drizzle-orm'
import { pgTable, text, timestamp, boolean, varchar, jsonb, index, integer } from 'drizzle-orm/pg-core'

// ─── User ───
export const user = pgTable(
  'user',
  {
    // Better-Auth uses string IDs (it generates them via createId)
    id: text('id').primaryKey(),
    email: text('email').notNull().unique(),
    emailVerified: boolean('email_verified').notNull().default(false),
    name: text('name').notNull(),
    image: text('image'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),

    // ─── Custom ilmmate fields ───

    /** Username — public-facing handle (community, leaderboard). 3-20 chars. */
    username: varchar('username', { length: 20 }).notNull().unique(),

    /** Detected learning style from VARK (V/A/R/K scores). Null until VARK completed. */
    learningStyleJson: jsonb('learning_style_json').$type<{
      v: number
      a: number
      r: number
      k: number
      dominant: 'V' | 'A' | 'R' | 'K' | 'multimodal'
      completedAt: string
    }>(),

    /** Primary subject area — drives aura color in UI. */
    primarySubject: varchar('primary_subject', { length: 16 }).$type<
      'it' | 'econ' | 'lang' | 'sci' | 'hum' | 'math' | null
    >(),

    /** Tier (DECISIONS.md §0): 'free' v1, 'premium' from Month 2. */
    tier: varchar('tier', { length: 16 }).notNull().default('free'),
    tierExpiresAt: timestamp('tier_expires_at', { withTimezone: true }),

    /** Last seen — used for "Hozir hamjamiyatda" features. */
    lastActiveAt: timestamp('last_active_at', { withTimezone: true }),

    /** Cumulative Nur balance (lifetime earned, never deducted). Drives level. */
    nurBalance: integer('nur_balance').notNull().default(0),

    // ─── Streak tracking ───

    /** Current consecutive-day streak. Increments on first activity each day. */
    currentStreak: integer('current_streak').notNull().default(0),

    /** All-time longest streak. */
    longestStreak: integer('longest_streak').notNull().default(0),

    /** Last day user did anything (ISO YYYY-MM-DD). Powers streak break detection. */
    lastStreakDay: varchar('last_streak_day', { length: 10 }),

    // ─── Demographic + onboarding answers ───

    /** Age — 8 to 99. Optional. */
    age: integer('age'),

    /** Role: 'student' | 'university' | 'teacher' | 'other' */
    role: varchar('role', { length: 16 }).$type<
      'student' | 'university' | 'teacher' | 'other' | null
    >(),

    /** Grade or course number. For students: 5-11. For university: 1-6. */
    grade: varchar('grade', { length: 8 }),

    /** Gender: 'male' | 'female' | 'prefer_not_say' */
    gender: varchar('gender', { length: 16 }).$type<
      'male' | 'female' | 'prefer_not_say' | null
    >(),

    /** City — free text, optional. */
    city: varchar('city', { length: 64 }),

    /** Learning goal: 'exam' | 'growth' | 'curiosity' | 'other' */
    goal: varchar('goal', { length: 32 }).$type<
      'exam' | 'growth' | 'curiosity' | 'other' | null
    >(),

    /** How they found ilmmate: 'instagram' | 'telegram' | 'friend' | 'google' | 'other' */
    referralSource: varchar('referral_source', { length: 32 }).$type<
      'instagram' | 'telegram' | 'friend' | 'google' | 'other' | null
    >(),

    /** Soft delete. */
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => ({
    usernameIdx: index('user_username_idx').on(table.username),
    tierIdx: index('user_tier_idx').on(table.tier),
    lastActiveIdx: index('user_last_active_idx').on(table.lastActiveAt),
  }),
)

// ─── Session ───
// Better-Auth manages sessions. Don't modify the column shape unless their docs change.
export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    token: text('token').notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (table) => ({
    userIdx: index('session_user_idx').on(table.userId),
    tokenIdx: index('session_token_idx').on(table.token),
    expiresIdx: index('session_expires_idx').on(table.expiresAt),
  }),
)

// ─── Account ───
// OAuth providers + credentials. Better-Auth stores password hashes here when
// using email+password auth (in the `password` field for `credential` provider).
export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userIdx: index('account_user_idx').on(table.userId),
    providerIdx: index('account_provider_idx').on(table.providerId, table.accountId),
  }),
)

// ─── Verification ───
// Email verification tokens, password reset tokens.
export const verification = pgTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    identifierIdx: index('verification_identifier_idx').on(table.identifier),
    expiresIdx: index('verification_expires_idx').on(table.expiresAt),
  }),
)

// Suppress unused import warning — sql is used in pg-specific scenarios
// eslint-disable-next-line @typescript-eslint/no-unused-expressions
sql

// ─── Type exports ───
export type User = typeof user.$inferSelect
export type NewUser = typeof user.$inferInsert
export type Session = typeof session.$inferSelect
export type Account = typeof account.$inferSelect
