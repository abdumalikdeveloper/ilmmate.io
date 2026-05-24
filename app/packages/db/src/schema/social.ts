/**
 * Social schema — community features.
 *
 * Not used in Phase 3, but declared early. Friendships use a normalized
 * (user_a, user_b) pattern with a canonical sort order to prevent duplicates.
 */

import {
  pgTable,
  text,
  varchar,
  jsonb,
  timestamp,
  index,
  uniqueIndex,
  uuid,
  primaryKey,
  integer,
} from 'drizzle-orm/pg-core'
import { user } from './auth'
import { document } from './content'

// ─── Friendships ───
//
// One row per friendship. Canonical order: user_a_id < user_b_id (lexicographic).
// This prevents (A,B) and (B,A) duplicates.
export const friendship = pgTable(
  'friendship',
  {
    userAId: text('user_a_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    userBId: text('user_b_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),

    /** 'pending' | 'accepted' | 'blocked' */
    status: varchar('status', { length: 16 }).notNull().default('pending'),

    /** Who initiated the request (user_a or user_b). */
    requestedBy: text('requested_by')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.userAId, table.userBId] }),
    userAIdx: index('friendship_user_a_idx').on(table.userAId),
    userBIdx: index('friendship_user_b_idx').on(table.userBId),
  }),
)

// ─── Study groups (persistent communities) ───
export const studyGroup = pgTable('study_group', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  description: text('description'),
  /** Subject area — drives aura color. */
  primarySubject: varchar('primary_subject', { length: 16 }),
  /** Is this group invite-only? */
  isPrivate: varchar('is_private', { length: 8 }).notNull().default('false'),
  ownerId: text('owner_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),

  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
})

export const studyGroupMember = pgTable(
  'study_group_member',
  {
    groupId: uuid('group_id')
      .notNull()
      .references(() => studyGroup.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    /** 'owner' | 'admin' | 'member' */
    role: varchar('role', { length: 16 }).notNull().default('member'),
    joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.groupId, table.userId] }),
    userIdx: index('study_group_member_user_idx').on(table.userId),
  }),
)

// ─── Live study rooms (ephemeral, real-time) ───
export const studyRoom = pgTable('study_room', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  ownerId: text('owner_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  /** Linked group, if any. */
  groupId: uuid('group_id').references(() => studyGroup.id, { onDelete: 'set null' }),

  /** Active sessions auto-expire after 12h of inactivity (cron job). */
  lastActiveAt: timestamp('last_active_at', { withTimezone: true }).notNull().defaultNow(),
  /** Whiteboard state (tldraw JSON). */
  whiteboardJson: jsonb('whiteboard_json'),

  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  closedAt: timestamp('closed_at', { withTimezone: true }),
})

// ─── Messages (DMs + room chats) ───
export const message = pgTable(
  'message',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    fromUserId: text('from_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),

    /** Set for DMs. */
    toUserId: text('to_user_id').references(() => user.id, { onDelete: 'cascade' }),
    /** Set for room messages. */
    roomId: uuid('room_id').references(() => studyRoom.id, { onDelete: 'cascade' }),

    content: text('content').notNull(),
    /** Attachments, formatting hints, etc. */
    metadata: jsonb('metadata'),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    editedAt: timestamp('edited_at', { withTimezone: true }),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => ({
    dmIdx: index('message_dm_idx').on(table.fromUserId, table.toUserId, table.createdAt),
    roomIdx: index('message_room_idx').on(table.roomId, table.createdAt),
  }),
)

// ─── User follow (Phase 9a-2 — community) ───
// Asymmetric follow relationship. User A follows User B means A sees B's
// activity in their feed. B doesn't have to follow back.
export const userFollow = pgTable(
  'user_follow',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** Who is following */
    followerId: text('follower_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    /** Who is being followed */
    followeeId: text('followee_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),

    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    // Each pair must be unique — can't follow same user twice
    pairIdx: uniqueIndex('user_follow_pair_idx').on(
      table.followerId,
      table.followeeId,
    ),
    // Fast lookup: who does X follow?
    followerIdx: index('user_follow_follower_idx').on(table.followerId),
    // Fast lookup: who follows X?
    followeeIdx: index('user_follow_followee_idx').on(table.followeeId),
  }),
)

// ─── Activity feed events (Phase 9a-2) ───
// Lightweight event log for feed display. Created when users do something
// notable: level up, badge unlock, material publish, streak milestone, etc.
//
// NOT used for everything — only what's worth showing in feed.
export const activityEvent = pgTable(
  'activity_event',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    /** Type: 'level_up' | 'badge_unlock' | 'material_publish' | 'streak_milestone' | 'roadmap_complete' */
    kind: varchar('kind', { length: 32 }).notNull(),
    /** Free-form payload for rendering (badge id, level name, doc id, etc.) */
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),

    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    userIdx: index('activity_event_user_idx').on(table.userId, table.createdAt),
    kindIdx: index('activity_event_kind_idx').on(table.kind, table.createdAt),
  }),
)

// ─── Class / Study Group (Phase 9a-3 — community) ───
// A class is a private community owned by a teacher/admin (the creator).
// Students join via a 6-character invite code. Each class has its own
// leaderboard (Nur earned in last 7 days, restricted to members).
//
// Differs from existing `studyGroup` stub which used UUID join (not human-typeable).
export const classRoom = pgTable(
  'class_room',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** 6-character uppercase invite code (e.g. "ABCDEF") */
    code: varchar('code', { length: 6 }).notNull(),
    /** Display name shown in dashboards (e.g. "11-B sinf · Matematika") */
    name: varchar('name', { length: 80 }).notNull(),
    /** Subject hint (free text) */
    subject: varchar('subject', { length: 32 }),
    /** Teacher / admin who created the class */
    ownerId: text('owner_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
  },
  (table) => ({
    codeIdx: uniqueIndex('class_room_code_idx').on(table.code),
    ownerIdx: index('class_room_owner_idx').on(table.ownerId),
  }),
)

export const classRoomMember = pgTable(
  'class_room_member',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    classId: uuid('class_id')
      .notNull()
      .references(() => classRoom.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    /** 'owner' | 'member' */
    role: varchar('role', { length: 16 }).notNull().default('member'),

    joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    pairIdx: uniqueIndex('class_member_pair_idx').on(table.classId, table.userId),
    userIdx: index('class_member_user_idx').on(table.userId),
    classIdx: index('class_member_class_idx').on(table.classId),
  }),
)

// ─── Now studying status (Phase 9a-6) ───
// Real-time presence indicator. Set when user starts a focus session
// (Pomodoro, review, quiz, etc). Auto-expires after expiresAt.
// One row per user — UPSERT pattern.
export const studySession = pgTable(
  'study_session',
  {
    userId: text('user_id')
      .primaryKey()
      .references(() => user.id, { onDelete: 'cascade' }),

    /** What activity: 'pomodoro' | 'review' | 'quiz' | 'reading' */
    activity: varchar('activity', { length: 16 }).notNull(),
    /** Optional subject/topic label */
    subject: varchar('subject', { length: 64 }),
    /** When the session started */
    startedAt: timestamp('started_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    /** Auto-expiry: queries treat status as inactive if past this */
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => ({
    expiresIdx: index('study_session_expires_idx').on(table.expiresAt),
  }),
)

// ─── Streak buddies (Phase 9a-6) ───
// Mutual streak competition: 2-5 users team up and their *combined* streak
// continues only if all of them are active each day. If one breaks, all break.
//
// Group has an owner who creates it. Others join by invitation (we use the
// classRoom code pattern for simplicity — short code, all members in one group).
export const streakBuddyGroup = pgTable(
  'streak_buddy_group',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: varchar('code', { length: 6 }).notNull(),
    name: varchar('name', { length: 60 }).notNull(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    /** Current group streak in days. Resets to 0 when any member misses a day. */
    currentStreak: integer('current_streak').notNull().default(0),
    /** Best streak the group ever reached */
    longestStreak: integer('longest_streak').notNull().default(0),
    /** Last day all members were active (YYYY-MM-DD). NULL = never active together. */
    lastFullDay: varchar('last_full_day', { length: 10 }),

    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
  },
  (table) => ({
    codeIdx: uniqueIndex('streak_buddy_code_idx').on(table.code),
    ownerIdx: index('streak_buddy_owner_idx').on(table.ownerId),
  }),
)

export const streakBuddyMember = pgTable(
  'streak_buddy_member',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: uuid('group_id')
      .notNull()
      .references(() => streakBuddyGroup.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    joinedAt: timestamp('joined_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    pairIdx: uniqueIndex('streak_buddy_pair_idx').on(
      table.groupId,
      table.userId,
    ),
    userIdx: index('streak_buddy_user_idx').on(table.userId),
  }),
)

// `integer` is imported below from drizzle-orm/pg-core — make sure it's in scope

// ─── Group Challenges (Phase 9a-8) ───
// Weekly Nur competition between 3-6 friends. Each challenge runs Monday→Sunday.
// Winner gets bonus Nur (and optionally a badge).
//
// Lifecycle:
//   created (waiting for members) → active (Mon 00:00) → finished (Sun 23:59)
//
// Owner creates with a target duration (1 week default). Members join via code.
// Once owner clicks "start", challenge becomes active and locks new joins.
export const challengeGroup = pgTable(
  'challenge_group',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: varchar('code', { length: 6 }).notNull(),
    name: varchar('name', { length: 60 }).notNull(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),

    /** 'pending' | 'active' | 'finished' | 'cancelled' */
    status: varchar('status', { length: 16 }).notNull().default('pending'),
    /** When the challenge becomes active (auto-computed on start) */
    startedAt: timestamp('started_at', { withTimezone: true }),
    /** Auto-computed: startedAt + durationDays */
    endsAt: timestamp('ends_at', { withTimezone: true }),
    /** Duration in days (default 7 = one week) */
    durationDays: integer('duration_days').notNull().default(7),

    /** Set when challenge finishes — winner's userId */
    winnerId: text('winner_id'),
    /** Bonus Nur awarded to winner */
    bonusNur: integer('bonus_nur').notNull().default(100),

    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    codeIdx: uniqueIndex('challenge_group_code_idx').on(table.code),
    ownerIdx: index('challenge_group_owner_idx').on(table.ownerId),
    statusIdx: index('challenge_group_status_idx').on(table.status, table.endsAt),
  }),
)

export const challengeMember = pgTable(
  'challenge_member',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    challengeId: uuid('challenge_id')
      .notNull()
      .references(() => challengeGroup.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    joinedAt: timestamp('joined_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    pairIdx: uniqueIndex('challenge_member_pair_idx').on(
      table.challengeId,
      table.userId,
    ),
    userIdx: index('challenge_member_user_idx').on(table.userId),
  }),
)

// ─── Study Buddy intent (Phase 9a-9) ───
// User-set "I want a study partner" profile.
// Visible in matching queries when both users have it.
//
// One row per user — UPSERT pattern.
export const buddyIntent = pgTable(
  'buddy_intent',
  {
    userId: text('user_id')
      .primaryKey()
      .references(() => user.id, { onDelete: 'cascade' }),

    /** Main goal: 'dtm' | 'ielts' | 'sat' | 'school' | 'self_study' | 'other' */
    goal: varchar('goal', { length: 32 }).notNull(),
    /** When goal = 'other', the user's own goal name. */
    goalCustom: varchar('goal_custom', { length: 60 }),
    /** Subject they're focused on (free text, but usually matches our subject list) */
    subject: varchar('subject', { length: 64 }),
    /** Free-text bio about what they want from a buddy */
    bio: text('bio'),
    /** Visibility: 1 = visible in matching, 0 = paused */
    isActive: integer('is_active').notNull().default(1),

    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    activeIdx: index('buddy_intent_active_idx').on(
      table.isActive,
      table.goal,
    ),
  }),
)

// ─── DM (Direct Messages — Phase 9a-9) ───
// Asymmetric: user A messages user B. Conversations are derived from
// message rows (no separate "conversation" table — keeps it simple).
//
// Rules enforced in router:
//   - Both users must have an active buddyIntent OR be following each other
//   - Block list — receiver can hide all from a sender
export const directMessage = pgTable(
  'direct_message',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    fromUserId: text('from_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    toUserId: text('to_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),

    body: text('body').notNull(),

    /** When the recipient read it. NULL = unread. */
    readAt: timestamp('read_at', { withTimezone: true }),

    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => ({
    // Conversation lookup: between A and B, chronological
    conversationIdx: index('dm_conversation_idx').on(
      table.fromUserId,
      table.toUserId,
      table.createdAt,
    ),
    // Inbox lookup
    inboxIdx: index('dm_inbox_idx').on(
      table.toUserId,
      table.readAt,
      table.createdAt,
    ),
  }),
)

// ─── DM Block list ───
// "I don't want to receive messages from this user."
export const dmBlock = pgTable(
  'dm_block',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    blockerId: text('blocker_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    blockedId: text('blocked_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),

    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    pairIdx: uniqueIndex('dm_block_pair_idx').on(
      table.blockerId,
      table.blockedId,
    ),
  }),
)

// ─── In-app notifications ───
// One row per notification event for a user. The bell dropdown reads recent
// rows; unread count drives the badge. `type` controls the icon/label, `data`
// holds event-specific fields (e.g. fromUsername, link).
export const notification = pgTable(
  'notification',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    /** 'dm' | 'buddy' | 'badge' | 'level' | 'qa_answer' | 'qa_question' | 'follow' */
    type: varchar('type', { length: 24 }).notNull(),
    /** Short message shown in the dropdown (already localized Uzbek). */
    message: text('message').notNull(),
    /** Optional in-app link to open when clicked. */
    link: text('link'),
    /** Extra structured data (actor username, ids, etc.). */
    data: jsonb('data'),
    readAt: timestamp('read_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    userIdx: index('notification_user_idx').on(table.userId, table.createdAt),
    unreadIdx: index('notification_unread_idx').on(table.userId, table.readAt),
  }),
)

export type Notification = typeof notification.$inferSelect

// ─── Class materials ───
// Links a document to a class. The document still lives in `document`; this
// just shares it with a class so all members can study it.
export const classMaterial = pgTable(
  'class_material',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    classId: uuid('class_id')
      .notNull()
      .references(() => classRoom.id, { onDelete: 'cascade' }),
    documentId: uuid('document_id')
      .notNull()
      .references(() => document.id, { onDelete: 'cascade' }),
    /** Who shared it (owner or member). */
    sharedById: text('shared_by_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    pairIdx: uniqueIndex('class_material_pair_idx').on(
      table.classId,
      table.documentId,
    ),
    classIdx: index('class_material_class_idx').on(table.classId, table.createdAt),
  }),
)

// ─── Class chat ───
// Simple group chat per class. Newest messages shown last.
export const classMessage = pgTable(
  'class_message',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    classId: uuid('class_id')
      .notNull()
      .references(() => classRoom.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    body: text('body').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => ({
    classIdx: index('class_message_class_idx').on(table.classId, table.createdAt),
  }),
)

// ─── Class quiz (assignment) ───
// A quiz the owner assigns to the class. Reuses the same generated-quiz JSON
// shape as the personal quiz, stored inline here for simplicity. Each member's
// attempt is recorded in classQuizAttempt.
export const classQuiz = pgTable(
  'class_quiz',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    classId: uuid('class_id')
      .notNull()
      .references(() => classRoom.id, { onDelete: 'cascade' }),
    /** Source document this quiz was generated from (optional). */
    documentId: uuid('document_id').references(() => document.id, {
      onDelete: 'set null',
    }),
    createdById: text('created_by_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    /** Array of { prompt, options[], correctIndex, explanation } */
    questionsJson: jsonb('questions_json').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    classIdx: index('class_quiz_class_idx').on(table.classId, table.createdAt),
  }),
)

export const classQuizAttempt = pgTable(
  'class_quiz_attempt',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    classQuizId: uuid('class_quiz_id')
      .notNull()
      .references(() => classQuiz.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    scorePct: integer('score_pct').notNull(),
    correctCount: integer('correct_count').notNull(),
    totalCount: integer('total_count').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    pairIdx: uniqueIndex('class_quiz_attempt_pair_idx').on(
      table.classQuizId,
      table.userId,
    ),
    quizIdx: index('class_quiz_attempt_quiz_idx').on(table.classQuizId),
  }),
)

export type ClassMaterial = typeof classMaterial.$inferSelect
export type ClassMessage = typeof classMessage.$inferSelect
export type ClassQuiz = typeof classQuiz.$inferSelect
export type ClassQuizAttempt = typeof classQuizAttempt.$inferSelect
