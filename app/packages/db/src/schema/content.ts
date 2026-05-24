/**
 * Content schema — uploaded materials and their processed chunks.
 *
 * pgvector is used for document_chunks.embedding (1024-dim per Voyage AI).
 * Vector indexes are added via raw SQL in migrations (Drizzle doesn't yet
 * have first-class pgvector index syntax).
 *
 * Most of this is unused in Phase 3. Schema is declared early so that
 * Block C and Phase 5 don't trigger migrations that affect existing data.
 */

import {
  pgTable,
  text,
  varchar,
  jsonb,
  timestamp,
  bigint,
  integer,
  index,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { user } from './auth'

// ─── Documents ───
export const document = pgTable(
  'document',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),

    title: text('title').notNull(),

    /** 'pdf' | 'docx' | 'pptx' | 'audio' | 'video' | 'image' | 'youtube' | 'web' | 'handwriting' */
    sourceType: varchar('source_type', { length: 32 }).notNull(),

    /** R2 object key (when applicable). Null for YouTube/web links. */
    r2Key: text('r2_key'),

    /** Source URL for YouTube/web ingests. */
    sourceUrl: text('source_url'),

    /** File size in bytes (when known). */
    sizeBytes: bigint('size_bytes', { mode: 'number' }),

    /** Raw extracted text — set after processing. */
    rawText: text('raw_text'),

    /** Free-form metadata (page count, duration, language, etc.). */
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),

    /** Processing status: 'queued' | 'processing' | 'ready' | 'failed' */
    status: varchar('status', { length: 16 }).notNull().default('queued'),

    /** Error message if processing failed. */
    errorMessage: text('error_message'),

    // ─── Public library (Phase 9a) ───
    /** Has the user shared this material publicly to /explore? */
    isPublic: integer('is_public').notNull().default(0), // 0 = private, 1 = public
    /** When made public (for sorting newest in /explore). */
    publishedAt: timestamp('published_at', { withTimezone: true }),
    /** Subject tag — used in /explore filters. e.g. 'matematika', 'tarix', 'fizika' */
    subject: varchar('subject', { length: 32 }),
    /** Grade level — '5', '6', ..., '11', 'oliy', 'umumiy'. Optional. */
    gradeLevel: varchar('grade_level', { length: 16 }),
    /** Short author-written description for the library card (1-2 sentences). */
    publicDescription: text('public_description'),
    /** Counter — how many users have saved this material to their own javon */
    saveCount: integer('save_count').notNull().default(0),
    /** Counter — views in /explore page */
    viewCount: integer('view_count').notNull().default(0),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => ({
    userCreatedIdx: index('document_user_created_idx').on(table.userId, table.createdAt),
    statusIdx: index('document_status_idx').on(table.status),
    publicIdx: index('document_public_idx').on(table.isPublic, table.publishedAt),
    publicSubjectIdx: index('document_public_subject_idx').on(
      table.isPublic,
      table.subject,
    ),
  }),
)

// ─── Document chunks (pgvector) ───
//
// NOTE: Drizzle's vector column type is supported via a custom type expression.
// We use `text` here as a placeholder; the actual `vector(1024)` column is
// declared in a custom migration SQL file (see migrations/0001_pgvector_setup.sql)
// and accessed via raw SQL for similarity searches.
//
// The IVFFlat index for similarity is created in the same migration.
export const documentChunk = pgTable(
  'document_chunk',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    documentId: uuid('document_id')
      .notNull()
      .references(() => document.id, { onDelete: 'cascade' }),

    /** Chunk text content. */
    content: text('content').notNull(),

    /** Position within the document (0-indexed). */
    chunkIndex: integer('chunk_index').notNull(),

    /** Section path (e.g. "Chapter 4 > Section 2"). */
    sectionPath: text('section_path'),

    /**
     * Embedding vector — declared as `vector(1024)` in raw migration SQL,
     * not in this Drizzle schema. The migration adds the column.
     * Drizzle TypeScript only sees the other columns.
     */
    // embedding: vector('embedding', { dimensions: 1024 }),   ← future-proofing

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    documentIdx: index('document_chunk_document_idx').on(table.documentId, table.chunkIndex),
  }),
)

export type Document = typeof document.$inferSelect

// ─── Document saves (Phase 9a — community) ───
// When user A saves a public document from user B, this creates a copy
// in user A's javon. The copy is independent (own SM-2 progress, etc.),
// but we track origin via originalDocumentId.
export const documentSave = pgTable(
  'document_save',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    /** The public document being saved */
    originalDocumentId: uuid('original_document_id')
      .notNull()
      .references(() => document.id, { onDelete: 'cascade' }),
    /** The user's local copy (created on save) */
    copyDocumentId: uuid('copy_document_id')
      .notNull()
      .references(() => document.id, { onDelete: 'cascade' }),

    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    userOriginalIdx: index('document_save_user_original_idx').on(
      table.userId,
      table.originalDocumentId,
    ),
    originalIdx: index('document_save_original_idx').on(
      table.originalDocumentId,
    ),
  }),
)
export type DocumentChunk = typeof documentChunk.$inferSelect

// ─── Material rating + review (Phase 9a-4) ───
// One row per (user, document) — users can update their existing rating.
// Anonymous review = star only, no comment.
export const materialRating = pgTable(
  'material_rating',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** Who is rating */
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    /** The (public) document being rated */
    documentId: uuid('document_id')
      .notNull()
      .references(() => document.id, { onDelete: 'cascade' }),

    /** 1-5 stars */
    stars: integer('stars').notNull(),
    /** Optional short comment (max 500 chars) */
    comment: text('comment'),

    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    // One rating per user per document
    pairIdx: uniqueIndex('material_rating_pair_idx').on(
      table.userId,
      table.documentId,
    ),
    // Fast lookup: all ratings for a document
    documentIdx: index('material_rating_document_idx').on(table.documentId),
  }),
)

// ─── Material Q&A (Phase 9a-7) ───
// Questions about a specific public material. Anyone can ask, anyone can
// answer. Upvotes determine sort order. Author can mark "accepted answer".
export const materialQuestion = pgTable(
  'material_question',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    documentId: uuid('document_id')
      .notNull()
      .references(() => document.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),

    body: text('body').notNull(),

    /** Number of answers (denormalized for sort) */
    answerCount: integer('answer_count').notNull().default(0),
    /** Net votes (upvotes - downvotes) */
    voteCount: integer('vote_count').notNull().default(0),
    /** The "best" answer marked by the question author */
    acceptedAnswerId: uuid('accepted_answer_id'),

    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => ({
    documentIdx: index('material_question_document_idx').on(
      table.documentId,
      table.createdAt,
    ),
    userIdx: index('material_question_user_idx').on(table.userId),
  }),
)

export const materialAnswer = pgTable(
  'material_answer',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    questionId: uuid('question_id')
      .notNull()
      .references(() => materialQuestion.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),

    body: text('body').notNull(),

    /** Net votes (upvotes - downvotes) */
    voteCount: integer('vote_count').notNull().default(0),

    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => ({
    questionIdx: index('material_answer_question_idx').on(
      table.questionId,
      table.voteCount,
    ),
    userIdx: index('material_answer_user_idx').on(table.userId),
  }),
)

// Vote (used for both questions and answers). target_type discriminator.
export const qaVote = pgTable(
  'qa_vote',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    /** 'question' | 'answer' */
    targetType: varchar('target_type', { length: 16 }).notNull(),
    /** UUID of question or answer */
    targetId: uuid('target_id').notNull(),
    /** 1 = upvote, -1 = downvote */
    value: integer('value').notNull(),

    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    pairIdx: uniqueIndex('qa_vote_pair_idx').on(
      table.userId,
      table.targetType,
      table.targetId,
    ),
    targetIdx: index('qa_vote_target_idx').on(
      table.targetType,
      table.targetId,
    ),
  }),
)
