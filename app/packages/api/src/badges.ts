/**
 * Badge catalog — 10 ta minimal badge.
 *
 * Har badge:
 *   - Stabil ID (DB'da saqlanadi)
 *   - O'zbekcha nom va tavsif
 *   - Icon (lucide icon name'i yoki emoji)
 *   - Tier (bronze/silver/gold/legendary)
 *   - Nur reward (badge ochilganda darrov beriladi)
 *   - Tekshiruv funksiyasi: foydalanuvchi bu badge'ga loyiqmi?
 *
 * Badge'lar yaratilganda Nur **darhol** beriladi (milestone kabi).
 */

import { and, eq, sql, type Db } from '@ilmmate/db'
import { user, document, flashcard, quizAttempt, userBadge, badge } from '@ilmmate/db/schema'

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'legendary'

export type BadgeDef = {
  id: string
  name: string
  description: string
  /** Emoji or lucide-react icon name */
  icon: string
  tier: BadgeTier
  nurReward: number
  /** Order in the badge wall (lower = first). */
  sortOrder: number
  /** Check if user qualifies for this badge. */
  check: (db: Db, userId: string) => Promise<boolean>
}

// ─── Helpers ─────────────────────────────────────────────────

async function countDocuments(db: Db, userId: string): Promise<number> {
  const row = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(document)
    .where(and(eq(document.userId, userId), sql`${document.deletedAt} IS NULL`))
  return row[0]?.count ?? 0
}

async function countReviewedCards(db: Db, userId: string): Promise<number> {
  // Count flashcards that have been reviewed at least once
  const row = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(flashcard)
    .where(
      and(
        eq(flashcard.userId, userId),
        sql`${flashcard.lastReviewedAt} IS NOT NULL`,
      ),
    )
  return row[0]?.count ?? 0
}

async function hasPerfectQuiz(db: Db, userId: string): Promise<boolean> {
  const row = await db
    .select({ id: quizAttempt.id })
    .from(quizAttempt)
    .where(
      and(eq(quizAttempt.userId, userId), sql`${quizAttempt.scorePct} >= 100`),
    )
    .limit(1)
  return row.length > 0
}

async function getStreak(db: Db, userId: string): Promise<number> {
  const u = await db.query.user.findFirst({
    where: eq(user.id, userId),
    columns: { currentStreak: true },
  })
  return u?.currentStreak ?? 0
}

async function getNurBalance(db: Db, userId: string): Promise<number> {
  const u = await db.query.user.findFirst({
    where: eq(user.id, userId),
    columns: { nurBalance: true },
  })
  return u?.nurBalance ?? 0
}

async function hasVarkResult(db: Db, userId: string): Promise<boolean> {
  const u = await db.query.user.findFirst({
    where: eq(user.id, userId),
    columns: { learningStyleJson: true },
  })
  return u?.learningStyleJson !== null && u?.learningStyleJson !== undefined
}

// ─── Badge definitions ───────────────────────────────────────

export const BADGES: BadgeDef[] = [
  {
    id: 'first_material',
    name: 'Yangi yo\'lovchi',
    description: 'Birinchi materialingizni yukladingiz',
    icon: '🌱',
    tier: 'bronze',
    nurReward: 0,
    sortOrder: 1,
    check: async (db, userId) => (await countDocuments(db, userId)) >= 1,
  },
  {
    id: 'bookworm',
    name: 'Kitobxon',
    description: '10 ta material to\'pladingiz',
    icon: '📚',
    tier: 'silver',
    nurReward: 0,
    sortOrder: 2,
    check: async (db, userId) => (await countDocuments(db, userId)) >= 10,
  },
  {
    id: 'sharpshooter',
    name: 'Mergan',
    description: 'Testdan 100% natija oldingiz',
    icon: '🎯',
    tier: 'silver',
    nurReward: 0,
    sortOrder: 3,
    check: async (db, userId) => hasPerfectQuiz(db, userId),
  },
  {
    id: 'streak_7',
    name: 'Yetti kun',
    description: '7 kunlik ketma-ket faoliyat',
    icon: '🔥',
    tier: 'bronze',
    nurReward: 0,
    sortOrder: 4,
    check: async (db, userId) => (await getStreak(db, userId)) >= 7,
  },
  {
    id: 'streak_30',
    name: 'O\'ttiz kun',
    description: '30 kunlik ketma-ket faoliyat — barqarorlik',
    icon: '⚡',
    tier: 'gold',
    nurReward: 0,
    sortOrder: 5,
    check: async (db, userId) => (await getStreak(db, userId)) >= 30,
  },
  {
    id: 'streak_100',
    name: 'Yuz kun',
    description: '100 kunlik ketma-ket faoliyat — sabr-toqat',
    icon: '💯',
    tier: 'legendary',
    nurReward: 0,
    sortOrder: 6,
    check: async (db, userId) => (await getStreak(db, userId)) >= 100,
  },
  {
    id: 'hundred_cards',
    name: 'Yuz karta',
    description: '100 ta flashkartani takrorlading',
    icon: '🃏',
    tier: 'silver',
    nurReward: 0,
    sortOrder: 7,
    check: async (db, userId) => (await countReviewedCards(db, userId)) >= 100,
  },
  {
    id: 'vark_done',
    name: 'Bilim qidiruvchi',
    description: 'VARK testidan o\'tdingiz — o\'rganish uslubingizni bildingiz',
    icon: '🧠',
    tier: 'bronze',
    nurReward: 0,
    sortOrder: 8,
    check: async (db, userId) => hasVarkResult(db, userId),
  },
  {
    id: 'star_reached',
    name: 'Yulduzga yetdi',
    description: 'Yulduz darajasiga ko\'tarildingiz',
    icon: '🌟',
    tier: 'gold',
    nurReward: 0, // Already large bonus from level itself
    sortOrder: 9,
    check: async (db, userId) => (await getNurBalance(db, userId)) >= 50_000,
  },
  {
    id: 'sun_reached',
    name: 'Quyoshga yetdi',
    description: 'Quyosh darajasiga — bilim manbai',
    icon: '☀️',
    tier: 'legendary',
    nurReward: 0,
    sortOrder: 10,
    check: async (db, userId) => (await getNurBalance(db, userId)) >= 300_000,
  },
]

/**
 * Check all badges for a user and unlock any newly qualified ones.
 * Returns the list of newly unlocked badges.
 *
 * Safe to call after any activity (review, quiz, material upload, VARK).
 * Internally fire-and-forget — we don't block the user's response on this.
 */
/**
 * Ensure the `badge` catalog rows exist in the DB. The BADGES array is the
 * source of truth; this upserts each definition so the `user_badge` foreign
 * key always resolves. Idempotent — safe to call often (runs once-ish thanks
 * to the in-memory guard, then ON CONFLICT keeps it cheap).
 */
let badgesSeeded = false
export async function ensureBadgesSeeded(db: Db): Promise<void> {
  if (badgesSeeded) return
  try {
    await db
      .insert(badge)
      .values(
        BADGES.map((b) => ({
          id: b.id,
          name: b.name,
          description: b.description,
          iconKey: b.icon,
          sortOrder: b.sortOrder,
          nurReward: b.nurReward,
          tier: b.tier,
        })),
      )
      .onConflictDoNothing()
    badgesSeeded = true
  } catch (err) {
    console.error('[ensureBadgesSeeded]', err)
  }
}

export async function checkAndUnlockBadges(
  db: Db,
  userId: string,
): Promise<BadgeDef[]> {
  // Make sure the badge catalog exists (FK target) before any insert.
  await ensureBadgesSeeded(db)

  // Get already-unlocked badges
  const existing = await db
    .select({ badgeId: userBadge.badgeId })
    .from(userBadge)
    .where(eq(userBadge.userId, userId))
  const unlockedSet = new Set(existing.map((e) => e.badgeId))

  const newlyUnlocked: BadgeDef[] = []

  for (const badge of BADGES) {
    if (unlockedSet.has(badge.id)) continue
    try {
      const qualifies = await badge.check(db, userId)
      if (qualifies) {
        // Insert into user_badge — ON CONFLICT DO NOTHING just in case
        await db
          .insert(userBadge)
          .values({ userId, badgeId: badge.id })
          .onConflictDoNothing()
        newlyUnlocked.push(badge)
        // Best-effort Telegram notification (no-op if not linked)
        void import('@ilmmate/auth/notify')
          .then((m) => m.notifyBadge(userId, badge.name))
          .catch((err) => console.error('[notifyBadge]', err))
        // In-app notification
        void import('./notifications')
          .then((m) => m.notifyBadgeInApp(db, userId, badge.name))
          .catch((err) => console.error('[notifyBadgeInApp]', err))
      }
    } catch (err) {
      console.error(`[checkAndUnlockBadges] ${badge.id}:`, err)
    }
  }

  return newlyUnlocked
}
