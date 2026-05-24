/**
 * One-time migration script: award +100 Nur to all users who completed VARK
 * before the Nur system existed (Phase 6).
 *
 * Idempotent — uses awardNur which checks nur_milestone for 'vark_completed'.
 * Safe to run multiple times.
 *
 * Run with:
 *   pnpm tsx packages/db/scripts/vark-retroactive.ts
 *
 * Or via dotenv:
 *   dotenv -e ../../.env.local -- tsx scripts/vark-retroactive.ts
 */

import { db, eq, isNotNull } from '@ilmmate/db'
import { user } from '@ilmmate/db/schema'
import { awardNur } from '@ilmmate/api/src/nur'

async function main() {
  console.log('[VARK retroactive] Starting...')

  // Find all users with a completed VARK (learningStyleJson is non-null)
  const users = await db
    .select({ id: user.id, username: user.username })
    .from(user)
    .where(isNotNull(user.learningStyleJson))

  console.log(`[VARK retroactive] Found ${users.length} users with VARK`)

  let awarded = 0
  let skipped = 0
  let errors = 0

  for (const u of users) {
    try {
      const result = await awardNur(db, {
        userId: u.id,
        reason: 'milestone_vark',
      })
      if (result.awarded > 0) {
        awarded++
        console.log(`  ✓ @${u.username}: +${result.awarded} Nur`)
      } else {
        skipped++
        // Already awarded — silent
      }
    } catch (err) {
      errors++
      console.error(`  ✗ @${u.username}:`, err)
    }
  }

  console.log('\n[VARK retroactive] Done.')
  console.log(`  Awarded: ${awarded}`)
  console.log(`  Skipped (already had bonus): ${skipped}`)
  console.log(`  Errors: ${errors}`)

  process.exit(0)
}

main().catch((err) => {
  console.error('[VARK retroactive] FATAL:', err)
  process.exit(1)
})
