/**
 * Nur transaction helper.
 *
 * Single source of truth for Nur movements. Every route that grants Nur
 * MUST go through `awardNur()` — this keeps spam prevention, daily caps,
 * and level-up detection in one place.
 *
 * Spam prevention has 3 layers:
 *   1. Per-entity daily cap (e.g. one Nur per card per day)
 *   2. Per-user daily cap (DAILY_CAP_NUR = 200)
 *   3. One-time milestones (saved in nur_milestone table)
 */

import { and, eq, gte, sql, type Db } from '@ilmmate/db'
import { nurTransaction, nurMilestone, user } from '@ilmmate/db/schema'
import { getLevelFor, type NurLevel } from './nur-levels'

const DAILY_CAP_NUR = 200

// ─── Reason keys — keep as enum string union ───
export type NurReason =
  | 'card_again' // Bilmadim — +1
  | 'card_hard' // Qiyin — +1
  | 'card_good' // Yaxshi — +2
  | 'card_easy' // Oson — +3
  | 'quiz_low' // <50% — +5
  | 'quiz_mid' // 50-79% — +10
  | 'quiz_high' // 80%+ — +20
  | 'daily_streak' // +5 har faollik kuni (auto)
  | 'milestone_streak_7' // +50 (one-time)
  | 'milestone_streak_30' // +200 (one-time)
  | 'milestone_streak_100' // +1000 (one-time)
  | 'milestone_vark' // +100 (one-time)
  | 'challenge_win' // Variable, from challengeGroup.bonusNur

const REASON_AMOUNT: Record<NurReason, number> = {
  card_again: 1,
  card_hard: 1,
  card_good: 2,
  card_easy: 3,
  quiz_low: 5,
  quiz_mid: 10,
  quiz_high: 20,
  daily_streak: 5,
  milestone_streak_7: 50,
  milestone_streak_30: 200,
  milestone_streak_100: 1000,
  milestone_vark: 100,
  challenge_win: 100, // Default — caller overrides via overrideAmount
}

/** Map review grade (0-3) to Nur reason. */
export function reviewGradeToReason(grade: 0 | 1 | 2 | 3): NurReason {
  switch (grade) {
    case 0:
      return 'card_again'
    case 1:
      return 'card_hard'
    case 2:
      return 'card_good'
    case 3:
      return 'card_easy'
  }
}

/** Map quiz score percentage to Nur reason. */
export function quizScoreToReason(percent: number): NurReason {
  if (percent >= 80) return 'quiz_high'
  if (percent >= 50) return 'quiz_mid'
  return 'quiz_low'
}

/** Today as YYYY-MM-DD in server time (matches activity.ts convention). */
function todayString(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Start of today as Date object. */
function startOfToday(): Date {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

export type AwardResult = {
  awarded: number
  /** If awarding caused user to cross a level threshold. */
  leveledUp: boolean
  /** New level (or current if no change). */
  level: NurLevel
  /** Previous level, only set if leveledUp = true. */
  previousLevel: NurLevel | null
  /** Reason why nothing was awarded (if awarded === 0). */
  skipReason?: 'daily_cap' | 'already_today' | 'milestone_taken'
}

/**
 * Award Nur to a user. Idempotent in the following sense:
 *   - If you call this twice in the same day for the same card → second call returns 0
 *   - If you call this for a milestone that's already unlocked → returns 0
 *   - If the user already hit their daily cap → returns partial (or 0)
 *
 * Returns the actual amount awarded + level info.
 */
export async function awardNur(
  db: Db,
  args: {
    userId: string
    reason: NurReason
    /** For dedup — e.g. flashcard.id. Required for card_* and quiz_*. */
    refType?: string
    refId?: string
    /** Override the default amount (rare — used by streak bonus where amount = day count). */
    overrideAmount?: number
  },
): Promise<AwardResult> {
  const amount = args.overrideAmount ?? REASON_AMOUNT[args.reason]
  const isMilestone = args.reason.startsWith('milestone_')

  // Layer 1 + 3: Check milestones / per-entity dedup
  if (isMilestone) {
    // Check nur_milestone table
    const milestoneKey = args.reason.replace('milestone_', '')
    const existing = await db.query.nurMilestone.findFirst({
      where: and(
        eq(nurMilestone.userId, args.userId),
        eq(nurMilestone.milestoneKey, milestoneKey),
      ),
      columns: { userId: true },
    })
    if (existing) {
      const u = await readUser(db, args.userId)
      return {
        awarded: 0,
        leveledUp: false,
        level: getLevelFor(u.nurBalance),
        previousLevel: null,
        skipReason: 'milestone_taken',
      }
    }
  } else if (args.refType && args.refId && args.reason.startsWith('card_')) {
    // For card reviews — dedup per card per day
    const existing = await db.query.nurTransaction.findFirst({
      where: and(
        eq(nurTransaction.userId, args.userId),
        eq(nurTransaction.refType, args.refType),
        eq(nurTransaction.refId, args.refId),
        gte(nurTransaction.createdAt, startOfToday()),
      ),
      columns: { id: true },
    })
    if (existing) {
      const u = await readUser(db, args.userId)
      return {
        awarded: 0,
        leveledUp: false,
        level: getLevelFor(u.nurBalance),
        previousLevel: null,
        skipReason: 'already_today',
      }
    }
  }
  // Note: quiz spam prevention is handled at the router level
  // (kuniga 5 quizgacha) since it depends on quiz_attempt count not Nur.

  // Layer 2: Daily cap
  const todayEarnings = await db
    .select({
      sum: sql<number>`coalesce(sum(${nurTransaction.delta}), 0)::int`,
    })
    .from(nurTransaction)
    .where(
      and(
        eq(nurTransaction.userId, args.userId),
        gte(nurTransaction.createdAt, startOfToday()),
        // Only count positive deltas — spending is unrelated
        sql`${nurTransaction.delta} > 0`,
      ),
    )

  const earnedToday = todayEarnings[0]?.sum ?? 0
  const remaining = Math.max(0, DAILY_CAP_NUR - earnedToday)

  // Milestones AND challenge wins bypass the daily cap — they're rare and earned
  const bypassesCap = isMilestone || args.reason === 'challenge_win'
  const finalAmount = bypassesCap ? amount : Math.min(amount, remaining)

  if (finalAmount === 0) {
    const u = await readUser(db, args.userId)
    return {
      awarded: 0,
      leveledUp: false,
      level: getLevelFor(u.nurBalance),
      previousLevel: null,
      skipReason: 'daily_cap',
    }
  }

  // Read previous balance for level-up detection
  const userBefore = await readUser(db, args.userId)
  const previousLevel = getLevelFor(userBefore.nurBalance)
  const newBalance = userBefore.nurBalance + finalAmount

  // Write transaction + update balance + milestone (if applicable) in a transaction
  await db.transaction(async (tx) => {
    await tx.insert(nurTransaction).values({
      userId: args.userId,
      delta: finalAmount,
      reason: args.reason,
      refType: args.refType ?? null,
      refId: args.refId ?? null,
    })

    await tx
      .update(user)
      .set({ nurBalance: newBalance })
      .where(eq(user.id, args.userId))

    if (isMilestone) {
      const milestoneKey = args.reason.replace('milestone_', '')
      await tx
        .insert(nurMilestone)
        .values({ userId: args.userId, milestoneKey })
        // If somehow already exists, do nothing — this is the safety net
        .onConflictDoNothing()
    }
  })

  const newLevel = getLevelFor(newBalance)
  const leveledUp = newLevel.index > previousLevel.index

  if (leveledUp) {
    // Best-effort Telegram notification (no-op if not linked)
    void import('@ilmmate/auth/notify')
      .then((m) => m.notifyLevelUp(userId, newLevel.name))
      .catch((err) => console.error('[notifyLevelUp]', err))
    // In-app notification
    void import('./notifications')
      .then((m) => m.notifyLevelInApp(db, userId, newLevel.name))
      .catch((err) => console.error('[notifyLevelInApp]', err))
  }

  return {
    awarded: finalAmount,
    leveledUp,
    level: newLevel,
    previousLevel: leveledUp ? previousLevel : null,
  }
}

/** Read user balance (small helper). */
async function readUser(db: Db, userId: string) {
  const u = await db.query.user.findFirst({
    where: eq(user.id, userId),
    columns: { nurBalance: true },
  })
  return { nurBalance: u?.nurBalance ?? 0 }
}

/** Check if user has hit a streak milestone today; award if so. */
export async function checkStreakMilestones(
  db: Db,
  userId: string,
  currentStreak: number,
): Promise<AwardResult[]> {
  const results: AwardResult[] = []

  // Check each milestone — they're idempotent so calling them all is safe
  if (currentStreak >= 100) {
    results.push(
      await awardNur(db, { userId, reason: 'milestone_streak_100' }),
    )
  }
  if (currentStreak >= 30) {
    results.push(await awardNur(db, { userId, reason: 'milestone_streak_30' }))
  }
  if (currentStreak >= 7) {
    results.push(await awardNur(db, { userId, reason: 'milestone_streak_7' }))
  }

  return results.filter((r) => r.awarded > 0)
}
