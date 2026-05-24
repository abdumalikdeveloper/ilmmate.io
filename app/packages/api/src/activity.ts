/**
 * Activity tracker.
 *
 * Called by review/quiz/document routers when the user does something
 * "trackable". Updates two things in one shot:
 *   1. daily_activity counter for today (UPSERT)
 *   2. user.currentStreak + lastStreakDay (with break detection)
 *
 * Streak rule:
 *   - First activity ever → streak = 1
 *   - Activity today, last was yesterday → streak += 1
 *   - Activity today, last was today → streak unchanged
 *   - Activity today, last was 2+ days ago → streak = 1 (reset)
 *
 * Day is server-side YYYY-MM-DD. Real timezone handling lands in Phase 8.
 */

import { sql, eq, type Db } from '@ilmmate/db'
import { dailyActivity, user } from '@ilmmate/db/schema'
import { awardNur } from './nur'

export type ActivityKind = 'cardsReviewed' | 'quizzesTaken' | 'materialsAdded'

/** Returns today as YYYY-MM-DD in server time. */
function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Returns yesterday as YYYY-MM-DD. */
function yesterday(): string {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * Increment today's counter for `kind` by `amount`. Also updates streak
 * if this is the user's first activity of the day.
 */
export async function trackActivity(
  db: Db,
  userId: string,
  kind: ActivityKind,
  amount: number = 1,
): Promise<void> {
  const day = today()

  // UPSERT into daily_activity. Postgres ON CONFLICT pattern.
  // We have no unique constraint on (userId, day) yet — add via migration,
  // but for now we check-and-insert/update.
  const existing = await db.query.dailyActivity.findFirst({
    where: (t, { and: andOp, eq: eqOp }) =>
      andOp(eqOp(t.userId, userId), eqOp(t.day, day)),
    columns: { id: true },
  })

  if (existing) {
    await db
      .update(dailyActivity)
      .set({
        [kind]: sql`${dailyActivity[kind]} + ${amount}`,
        updatedAt: new Date(),
      })
      .where(eq(dailyActivity.id, existing.id))
  } else {
    // First activity of the day → also update streak
    await db.insert(dailyActivity).values({
      userId,
      day,
      [kind]: amount,
    })

    await updateStreak(db, userId, day)
  }
}

/**
 * Update user's streak based on today vs lastStreakDay.
 */
async function updateStreak(
  db: Db,
  userId: string,
  todayStr: string,
): Promise<void> {
  const u = await db.query.user.findFirst({
    where: eq(user.id, userId),
    columns: {
      currentStreak: true,
      longestStreak: true,
      lastStreakDay: true,
    },
  })

  if (!u) return

  let newCurrent: number
  if (!u.lastStreakDay) {
    // First activity ever
    newCurrent = 1
  } else if (u.lastStreakDay === todayStr) {
    // Already counted for today — nothing to do
    return
  } else if (u.lastStreakDay === yesterday()) {
    // Continued from yesterday
    newCurrent = u.currentStreak + 1
  } else {
    // Gap — reset
    newCurrent = 1
  }

  const newLongest = Math.max(u.longestStreak, newCurrent)

  await db
    .update(user)
    .set({
      currentStreak: newCurrent,
      longestStreak: newLongest,
      lastStreakDay: todayStr,
    })
    .where(eq(user.id, userId))

  // Award daily streak Nur — this is the user's first activity today.
  // Fire-and-forget; we don't block on this. Errors are logged.
  void awardNur(db, {
    userId,
    reason: 'daily_streak',
    refType: 'streak_day',
    refId: todayStr,
  }).catch((err) => {
    console.error('[awardNur:daily_streak] error:', err)
  })
}
