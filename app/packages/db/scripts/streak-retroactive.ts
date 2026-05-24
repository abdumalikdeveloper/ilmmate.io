/**
 * One-time migration: award streak milestones (7/30/100 day) to users who
 * already crossed those thresholds before Phase 6.
 *
 * Idempotent — checkStreakMilestones uses nur_milestone for dedup.
 *
 * Run with:
 *   dotenv -e ../../.env.local -- tsx scripts/streak-retroactive.ts
 */

import { db, gte } from '@ilmmate/db'
import { user } from '@ilmmate/db/schema'
import { checkStreakMilestones } from '@ilmmate/api/src/nur'

async function main() {
  console.log('[Streak retroactive] Starting...')

  // Find all users whose longestStreak is >= 7 (eligible for at least one milestone)
  const users = await db
    .select({
      id: user.id,
      username: user.username,
      longestStreak: user.longestStreak,
    })
    .from(user)
    .where(gte(user.longestStreak, 7))

  console.log(`[Streak retroactive] Found ${users.length} users with streak >= 7`)

  let totalAwarded = 0
  let totalNur = 0

  for (const u of users) {
    try {
      const results = await checkStreakMilestones(db, u.id, u.longestStreak)
      const sum = results.reduce((s, r) => s + r.awarded, 0)
      if (sum > 0) {
        totalAwarded++
        totalNur += sum
        const milestoneNames = results
          .map((r) => `${r.awarded} Nur`)
          .join(', ')
        console.log(`  ✓ @${u.username} (${u.longestStreak} kun): ${milestoneNames}`)
      }
    } catch (err) {
      console.error(`  ✗ @${u.username}:`, err)
    }
  }

  console.log('\n[Streak retroactive] Done.')
  console.log(`  Users with new bonuses: ${totalAwarded}`)
  console.log(`  Total Nur awarded: ${totalNur}`)

  process.exit(0)
}

main().catch((err) => {
  console.error('[Streak retroactive] FATAL:', err)
  process.exit(1)
})
