/**
 * VARK schema — learning style questionnaire.
 *
 * 4 categories: Visual / Auditory / Reading-writing / Kinesthetic.
 * Per Phase 3 decisions: 20 questions, multi-select answers.
 *
 * `vark_questions` is seeded data (managed by us, not user-generated).
 * `vark_attempts` holds individual user submissions (one row per attempt).
 */

import { pgTable, text, integer, jsonb, timestamp, index, uuid } from 'drizzle-orm/pg-core'
import { user } from './auth'

// ─── Questions (seeded) ───
export const varkQuestion = pgTable('vark_question', {
  /** Stable numeric order (1-20). */
  id: integer('id').primaryKey(),

  /** Question text in Uzbek (Latin). */
  prompt: text('prompt').notNull(),

  /** Short context label shown above the question (optional). */
  context: text('context'),

  /**
   * Answer options. Each option maps to one of V/A/R/K.
   * User can select multiple — each selected option contributes 1 point to its category.
   *
   * Shape: { id: 'a'|'b'|'c'|'d', label: string, category: 'V'|'A'|'R'|'K' }
   */
  options: jsonb('options')
    .$type<Array<{ id: string; label: string; category: 'V' | 'A' | 'R' | 'K' }>>()
    .notNull(),

  /** Display order (same as `id` by default but can be tweaked for A/B). */
  sortOrder: integer('sort_order').notNull(),
})

// ─── Attempts ───
export const varkAttempt = pgTable(
  'vark_attempt',
  {
    id: uuid('id').primaryKey().defaultRandom(),

    /** User who submitted. Nullable for anonymous attempts. */
    userId: text('user_id').references(() => user.id, { onDelete: 'cascade' }),

    /**
     * Raw answers — map of question_id → array of selected option ids.
     * e.g. { "1": ["a", "c"], "2": ["b"], ... }
     */
    answersJson: jsonb('answers_json').$type<Record<string, string[]>>().notNull(),

    /**
     * Computed scores after server-side scoring.
     * { v: 8, a: 4, r: 12, k: 6, dominant: 'R' | 'multimodal', tied: ['V', 'R'] }
     */
    resultJson: jsonb('result_json').$type<{
      v: number
      a: number
      r: number
      k: number
      dominant: 'V' | 'A' | 'R' | 'K' | 'multimodal'
      tied: string[]
    }>(),

    /** Was this counted as the user's "official" learning style? */
    isOfficial: integer('is_official').notNull().default(1),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userIdx: index('vark_attempt_user_idx').on(table.userId, table.createdAt),
  }),
)

export type VarkQuestion = typeof varkQuestion.$inferSelect
export type VarkAttempt = typeof varkAttempt.$inferSelect
export type NewVarkAttempt = typeof varkAttempt.$inferInsert
