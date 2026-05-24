/**
 * System-level tables — configuration and operational data.
 *
 * - tier_limits: hot-reloadable per-tier daily/monthly limits (DECISIONS.md §10)
 * - feature_flags: staged rollouts, kill switches
 * - ai_cache: deduplication of identical prompts
 * - ai_usage: per-user, per-feature daily counters (rate limit hot path)
 */

import {
  pgTable,
  text,
  integer,
  bigint,
  varchar,
  boolean,
  jsonb,
  timestamp,
  date,
  index,
  primaryKey,
  uuid,
} from 'drizzle-orm/pg-core'
import { user } from './auth'

// ─── Tier limits ───
//
// Composite PK: (tier, feature). Updated via admin panel or seed script.
// Hot-reloaded by the rate limiter every 60 seconds.
export const tierLimit = pgTable(
  'tier_limit',
  {
    tier: varchar('tier', { length: 16 }).notNull(),
    feature: varchar('feature', { length: 64 }).notNull(),

    dailyLimit: integer('daily_limit').notNull(),
    monthlyLimit: integer('monthly_limit').notNull(),

    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.tier, table.feature] }),
  }),
)

// ─── Feature flags ───
//
// Simple key-value with optional staged rollout conditions.
export const featureFlag = pgTable('feature_flag', {
  /** Flag key — e.g. 'premium_enabled', 'public_limits_visible'. */
  name: varchar('name', { length: 64 }).primaryKey(),
  enabled: boolean('enabled').notNull().default(false),

  /**
   * Conditions for staged rollout, e.g.:
   *   { percentOfUsers: 10 }
   *   { userIds: ["user_abc", ...] }
   *   { tiers: ["premium"] }
   * Empty object = applies to everyone when enabled = true.
   */
  conditionsJson: jsonb('conditions_json').$type<Record<string, unknown>>().default({}),

  description: text('description'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// ─── AI cache (content-hash deduplication) ───
export const aiCache = pgTable(
  'ai_cache',
  {
    /** sha256(model + prompt_version + input). */
    cacheKey: varchar('cache_key', { length: 64 }).primaryKey(),

    model: varchar('model', { length: 32 }).notNull(),
    promptVersion: varchar('prompt_version', { length: 16 }).notNull(),

    responseJson: jsonb('response_json').notNull(),
    hitCount: integer('hit_count').notNull().default(0),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    lastHitAt: timestamp('last_hit_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    modelIdx: index('ai_cache_model_idx').on(table.model, table.createdAt),
  }),
)

// ─── AI usage (per-user, per-feature, per-day counters) ───
//
// Composite key: (user_id, feature, date). Each row tracks one day's usage.
// Rate limiter reads/writes here on every AI call. Indexed for hot path.
export const aiUsage = pgTable(
  'ai_usage',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    feature: varchar('feature', { length: 64 }).notNull(),
    date: date('date').notNull(),

    count: integer('count').notNull().default(0),

    /** Tokens consumed today, for cost tracking. */
    tokensIn: bigint('tokens_in', { mode: 'number' }).notNull().default(0),
    tokensOut: bigint('tokens_out', { mode: 'number' }).notNull().default(0),

    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.userId, table.feature, table.date] }),
    userDateIdx: index('ai_usage_user_date_idx').on(table.userId, table.date),
  }),
)

// ─── Roadmaps moved to learning.ts ───
// The active roadmap implementation lives in learning.ts (Phase 8a).
// This stub was removed to avoid duplicate exports.
