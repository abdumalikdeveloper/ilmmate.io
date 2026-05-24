/**
 * Leaderboard — weekly and all-time rankings by Nur earned.
 *
 * Weekly: sum of nur_transaction.delta for current ISO week (Monday-Sunday)
 * All-time: user.nurBalance (cumulative since registration)
 *
 * We include user.username, level info, and rank position.
 * Anonymous users (no username) are excluded.
 */

import { and, desc, eq, gte, sql, type Db } from '@ilmmate/db'
import { user, nurTransaction } from '@ilmmate/db/schema'
import { getLevelFor } from './nur-levels'

export type LeaderboardEntry = {
  rank: number
  userId: string
  username: string
  nurAmount: number
  levelName: string
  levelColor: string
  isMe: boolean
}

/** Start of current ISO week (Monday 00:00 in server time). */
function startOfWeek(): Date {
  const d = new Date()
  const day = d.getDay()
  // ISO week starts Monday. JS Date.getDay() returns 0 for Sunday.
  const daysToMonday = day === 0 ? 6 : day - 1
  d.setDate(d.getDate() - daysToMonday)
  d.setHours(0, 0, 0, 0)
  return d
}

/**
 * Weekly leaderboard — top N users by Nur earned this week.
 */
export async function getWeeklyLeaderboard(
  db: Db,
  currentUserId: string,
  limit: number = 50,
): Promise<{ entries: LeaderboardEntry[]; myEntry: LeaderboardEntry | null }> {
  const weekStart = startOfWeek()

  // Aggregate weekly Nur per user, joined with user info
  const rows = await db
    .select({
      userId: nurTransaction.userId,
      username: user.username,
      lifetimeBalance: user.nurBalance,
      weeklyDelta: sql<number>`coalesce(sum(${nurTransaction.delta}), 0)::int`,
    })
    .from(nurTransaction)
    .innerJoin(user, eq(nurTransaction.userId, user.id))
    .where(
      and(
        gte(nurTransaction.createdAt, weekStart),
        sql`${nurTransaction.delta} > 0`,
      ),
    )
    .groupBy(nurTransaction.userId, user.username, user.nurBalance)
    .orderBy(desc(sql`sum(${nurTransaction.delta})`))
    .limit(limit)

  const entries: LeaderboardEntry[] = rows.map((r, idx) => {
    const level = getLevelFor(r.lifetimeBalance) // level is based on lifetime, not weekly
    return {
      rank: idx + 1,
      userId: r.userId,
      username: r.username,
      nurAmount: r.weeklyDelta,
      levelName: level.name,
      levelColor: level.color,
      isMe: r.userId === currentUserId,
    }
  })

  // Find current user's entry — if they're in the top N, use that;
  // otherwise compute their actual rank separately.
  let myEntry = entries.find((e) => e.isMe) ?? null
  if (!myEntry) {
    // User isn't in top N — find their actual position
    const myRow = await db
      .select({
        username: user.username,
        lifetimeBalance: user.nurBalance,
        weeklyDelta: sql<number>`coalesce(sum(${nurTransaction.delta}), 0)::int`,
      })
      .from(nurTransaction)
      .innerJoin(user, eq(nurTransaction.userId, user.id))
      .where(
        and(
          eq(nurTransaction.userId, currentUserId),
          gte(nurTransaction.createdAt, weekStart),
          sql`${nurTransaction.delta} > 0`,
        ),
      )
      .groupBy(user.username, user.nurBalance)

    if (myRow[0] && myRow[0].weeklyDelta > 0) {
      // Count how many distinct users have a higher weekly Nur sum than me
      const aheadResult = await db.execute(sql`
        SELECT COUNT(*)::int AS count FROM (
          SELECT user_id, SUM(delta) AS total
          FROM nur_transaction
          WHERE created_at >= ${weekStart}
            AND delta > 0
          GROUP BY user_id
          HAVING SUM(delta) > ${myRow[0].weeklyDelta}
        ) ahead
      `)
      const aheadCount = Number(
        (aheadResult as unknown as Array<{ count: number }>)[0]?.count ?? 0,
      )
      const myRank = aheadCount + 1
      const level = getLevelFor(myRow[0].lifetimeBalance)
      myEntry = {
        rank: myRank,
        userId: currentUserId,
        username: myRow[0].username,
        nurAmount: myRow[0].weeklyDelta,
        levelName: level.name,
        levelColor: level.color,
        isMe: true,
      }
    }
  }

  return { entries, myEntry }
}

/**
 * All-time leaderboard — top N users by lifetime Nur balance.
 */
export async function getAllTimeLeaderboard(
  db: Db,
  currentUserId: string,
  limit: number = 50,
): Promise<{ entries: LeaderboardEntry[]; myEntry: LeaderboardEntry | null }> {
  const rows = await db
    .select({
      userId: user.id,
      username: user.username,
      balance: user.nurBalance,
    })
    .from(user)
    .where(sql`${user.nurBalance} > 0`)
    .orderBy(desc(user.nurBalance))
    .limit(limit)

  const entries: LeaderboardEntry[] = rows.map((r, idx) => {
    const level = getLevelFor(r.balance)
    return {
      rank: idx + 1,
      userId: r.userId,
      username: r.username,
      nurAmount: r.balance,
      levelName: level.name,
      levelColor: level.color,
      isMe: r.userId === currentUserId,
    }
  })

  let myEntry = entries.find((e) => e.isMe) ?? null
  if (!myEntry) {
    const myUser = await db.query.user.findFirst({
      where: eq(user.id, currentUserId),
      columns: { username: true, nurBalance: true },
    })
    if (myUser && myUser.nurBalance > 0) {
      const aheadRow = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(user)
        .where(sql`${user.nurBalance} > ${myUser.nurBalance}`)
      const myRank = (aheadRow[0]?.count ?? 0) + 1
      const level = getLevelFor(myUser.nurBalance)
      myEntry = {
        rank: myRank,
        userId: currentUserId,
        username: myUser.username,
        nurAmount: myUser.nurBalance,
        levelName: level.name,
        levelColor: level.color,
        isMe: true,
      }
    }
  }

  return { entries, myEntry }
}
