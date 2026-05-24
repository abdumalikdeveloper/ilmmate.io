/**
 * Learning instruments schema.
 *
 * Most of these are used in Phase 5+ when AI-generated content lands.
 * Declared now so structure is fixed.
 */

import {
  pgTable,
  text,
  integer,
  real,
  jsonb,
  timestamp,
  index,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { user } from './auth'
import { document } from './content'

// ─── Flashcards (SM-2 spaced repetition) ───
export const flashcard = pgTable(
  'flashcard',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    documentId: uuid('document_id').references(() => document.id, { onDelete: 'cascade' }),

    front: text('front').notNull(),
    back: text('back').notNull(),
    /** 'easy' | 'medium' | 'hard' — assigned by the generator. */
    difficulty: varchar('difficulty', { length: 8 }).notNull().default('medium'),

    // SM-2 fields
    ease: real('ease').notNull().default(2.5),
    interval: integer('interval').notNull().default(0),
    repetitions: integer('repetitions').notNull().default(0),
    dueAt: timestamp('due_at', { withTimezone: true }).notNull().defaultNow(),

    /** Last time the user reviewed this card. Powers "reviewed today" stat. */
    lastReviewedAt: timestamp('last_reviewed_at', { withTimezone: true }),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => ({
    userDueIdx: index('flashcard_user_due_idx').on(table.userId, table.dueAt),
    docIdx: index('flashcard_doc_idx').on(table.documentId),
    userReviewedIdx: index('flashcard_user_reviewed_idx').on(table.userId, table.lastReviewedAt),
  }),
)

// ─── Summary ───
/**
 * AI-generated summary for a document. One per document (replaced on regeneration).
 */
export const summary = pgTable(
  'summary',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    documentId: uuid('document_id')
      .notNull()
      .references(() => document.id, { onDelete: 'cascade' }),

    title: text('title').notNull(),
    /** Array of bullet-style key points. */
    keyPoints: jsonb('key_points').$type<string[]>().notNull(),
    /** One-sentence takeaway. */
    tldr: text('tldr').notNull(),

    /** Token usage for cost tracking. */
    tokensUsed: integer('tokens_used').notNull().default(0),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    docIdx: index('summary_doc_idx').on(table.documentId),
  }),
)

// ─── Quizzes ───
export const quiz = pgTable(
  'quiz',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    documentId: uuid('document_id').references(() => document.id, { onDelete: 'cascade' }),

    title: text('title').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userIdx: index('quiz_user_idx').on(table.userId, table.createdAt),
    docIdx: index('quiz_doc_idx').on(table.documentId),
  }),
)

export const quizQuestion = pgTable(
  'quiz_question',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    quizId: uuid('quiz_id')
      .notNull()
      .references(() => quiz.id, { onDelete: 'cascade' }),

    prompt: text('prompt').notNull(),
    /** Multiple choice: { options: [...], correctIndex: number } */
    /** Open-ended: { keyPoints: [...] } */
    questionType: varchar('question_type', { length: 16 }).notNull(),
    options: jsonb('options'),
    correctAnswer: jsonb('correct_answer'),
    explanation: text('explanation'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => ({
    quizIdx: index('quiz_question_quiz_idx').on(table.quizId, table.sortOrder),
  }),
)

export const quizAttempt = pgTable(
  'quiz_attempt',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    quizId: uuid('quiz_id')
      .notNull()
      .references(() => quiz.id, { onDelete: 'cascade' }),

    answersJson: jsonb('answers_json').notNull(),
    scorePct: real('score_pct').notNull(),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userIdx: index('quiz_attempt_user_idx').on(table.userId, table.createdAt),
  }),
)

// ─── Mind maps ───
// ─── Mind maps ───
export const mindMap = pgTable(
  'mind_map',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    documentId: uuid('document_id').references(() => document.id, { onDelete: 'cascade' }),

    title: text('title').notNull(),
    /**
     * Stored as JSON. Two formats supported:
     *   v1 (current): { format: 'mermaid', source: '...' }
     *   v2 (future):  { format: 'tldraw', nodes: [...], edges: [...] }
     */
    graphJson: jsonb('graph_json').notNull(),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userIdx: index('mind_map_user_idx').on(table.userId, table.createdAt),
    docIdx: index('mind_map_doc_idx').on(table.documentId),
  }),
)

// ─── Notes ───
export const note = pgTable(
  'note',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    documentId: uuid('document_id').references(() => document.id, { onDelete: 'set null' }),

    title: text('title').notNull(),
    contentMd: text('content_md').notNull(),
    tags: jsonb('tags').$type<string[]>().default([]),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => ({
    userIdx: index('note_user_idx').on(table.userId, table.updatedAt),
  }),
)

// ─── Mistake notebook ───
// ─── Formula/definition saver ───
export const formulaEntry = pgTable(
  'formula_entry',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    documentId: uuid('document_id').references(() => document.id, { onDelete: 'set null' }),

    /** Display label (e.g. "E = mc²" or "Newton's first law"). */
    label: text('label').notNull(),
    /** Full content (LaTeX, prose, or both). */
    content: text('content').notNull(),
    /** Type: 'formula' | 'definition' | 'theorem' */
    kind: varchar('kind', { length: 16 }).notNull().default('formula'),
    tags: jsonb('tags').$type<string[]>().default([]),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userIdx: index('formula_user_idx').on(table.userId, table.createdAt),
  }),
)

// ─── Daily activity (for stats + streak) ───
/**
 * One row per user per day they did something.
 * Counters are incremented atomically via UPSERT on (userId, day).
 *
 * Day is stored as ISO date string YYYY-MM-DD in user's local time. We accept
 * server-side day for simplicity in v1; timezone handling = Phase 8 polish.
 */
export const dailyActivity = pgTable(
  'daily_activity',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),

    /** ISO date YYYY-MM-DD. Unique per user. */
    day: varchar('day', { length: 10 }).notNull(),

    cardsReviewed: integer('cards_reviewed').notNull().default(0),
    quizzesTaken: integer('quizzes_taken').notNull().default(0),
    materialsAdded: integer('materials_added').notNull().default(0),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userDayIdx: index('daily_activity_user_day_idx').on(table.userId, table.day),
  }),
)

// ─── Roadmap (Phase 8a: AI personal learning plan) ───
export const roadmap = pgTable(
  'roadmap',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),

    title: text('title').notNull(),
    goal: text('goal').notNull(),
    durationDays: integer('duration_days').notNull(),
    dailyMinutes: integer('daily_minutes').notNull(),
    level: varchar('level', { length: 16 }).notNull(), // 'beginner' | 'intermediate' | 'advanced'
    /** Full plan JSON: { title, overview, dailyMinutes, days: RoadmapDay[] } */
    planJson: jsonb('plan_json').notNull(),

    /** Active roadmap shown on dashboard. Only one per user can be 'active'. */
    status: varchar('status', { length: 16 }).notNull().default('active'),
    /** Day 1 calendar date — used to compute "today's day" in the plan. */
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true }),

    // ─── Public roadmap (Phase 9a-5) ───
    /** Is this roadmap shared publicly? 0 = private, 1 = public */
    isPublic: integer('is_public').notNull().default(0),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    /** Short description shown in public listing */
    publicDescription: text('public_description'),
    /** Counter — how many users have forked this roadmap */
    forkCount: integer('fork_count').notNull().default(0),
    /** If this is a fork, points to the original. NULL for originals. */
    originalRoadmapId: uuid('original_roadmap_id'),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userIdx: index('roadmap_user_idx').on(table.userId, table.status),
    publicIdx: index('roadmap_public_idx').on(table.isPublic, table.publishedAt),
  }),
)

// ─── Roadmap day completion tracking ───
// One row per (user, roadmap, day_number) that's been marked complete.
export const roadmapDayCompletion = pgTable(
  'roadmap_day_completion',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    roadmapId: uuid('roadmap_id')
      .notNull()
      .references(() => roadmap.id, { onDelete: 'cascade' }),
    dayNumber: integer('day_number').notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    roadmapDayIdx: index('roadmap_day_idx').on(table.roadmapId, table.dayNumber),
  }),
)

// ─── ELI5 / Example cache (per-request to avoid re-charging API) ───
// Lightweight cache for AI explanations + examples generated on-demand.
// Keyed by hash of (documentId + concept). Auto-expires via TTL job (future).
export const aiExplanation = pgTable(
  'ai_explanation',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    documentId: uuid('document_id').references(() => document.id, {
      onDelete: 'cascade',
    }),
    /** Type: 'eli5' | 'examples' */
    kind: varchar('kind', { length: 16 }).notNull(),
    /** Hash of the input concept text, for dedup */
    inputHash: varchar('input_hash', { length: 64 }).notNull(),
    /** Original input text (truncated to 1000 chars for storage) */
    inputText: text('input_text').notNull(),
    /** Full AI output JSON */
    outputJson: jsonb('output_json').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userIdx: index('ai_explanation_user_idx').on(table.userId, table.kind),
    hashIdx: index('ai_explanation_hash_idx').on(table.userId, table.kind, table.inputHash),
  }),
)

// ─── Mistake notebook (Phase 8a) ───
// Auto-saves quiz attempt questions the user got wrong, plus user-added
// custom mistakes (from flashcards graded "Bilmadim", or manual entry).
export const mistake = pgTable(
  'mistake',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    documentId: uuid('document_id').references(() => document.id, {
      onDelete: 'set null',
    }),

    /** Source: 'quiz' | 'flashcard' | 'manual' */
    source: varchar('source', { length: 16 }).notNull(),
    /** The question or concept */
    question: text('question').notNull(),
    /** What the user answered (optional) */
    userAnswer: text('user_answer'),
    /** Correct answer + explanation */
    correctAnswer: text('correct_answer').notNull(),
    explanation: text('explanation'),

    /** Mark as resolved when user reviews it */
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userIdx: index('mistake_user_idx').on(table.userId, table.resolvedAt),
  }),
)

// ─── AI Chat (suhbatdosh) ───
// A conversation is either tied to a document (documentId set → material chat)
// or global (documentId null → general AI study companion). Messages belong
// to a conversation and store role + content. History is persisted so the
// user sees prior turns when they return.
export const chatConversation = pgTable(
  'chat_conversation',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    /** Null → global companion. Set → this material's chat. */
    documentId: uuid('document_id').references(() => document.id, {
      onDelete: 'cascade',
    }),
    /** Short title (first user message, truncated) for the conversation list. */
    title: text('title'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userIdx: index('chat_conversation_user_idx').on(table.userId, table.updatedAt),
    docIdx: index('chat_conversation_doc_idx').on(table.documentId),
  }),
)

export const chatMessage = pgTable(
  'chat_message',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => chatConversation.id, { onDelete: 'cascade' }),
    /** 'user' | 'assistant' */
    role: varchar('role', { length: 12 }).notNull(),
    content: text('content').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    convIdx: index('chat_message_conv_idx').on(table.conversationId, table.createdAt),
  }),
)
