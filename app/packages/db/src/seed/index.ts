/**
 * Seed orchestrator. Run with `pnpm db:seed`.
 *
 * Strategy: idempotent upserts. Re-running is safe — existing rows are
 * updated with the latest seed values, new rows inserted.
 *
 * Order matters:
 *   1. vark_question  — no FK dependencies, safe first
 *   2. tier_limit     — no FK dependencies
 *   3. feature_flag   — no FK dependencies
 *
 * Future seeds (badge, etc.) can be appended below.
 */

import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { sql } from 'drizzle-orm'
import * as schema from '../schema'
import { varkQuestions } from './vark-questions'
import { tierLimits } from './tier-limits'
import { featureFlags } from './feature-flags'

async function main() {
  const url = process.env.DATABASE_DIRECT_URL ?? process.env.DATABASE_URL
  if (!url) {
    console.error('DATABASE_DIRECT_URL (or DATABASE_URL) is required for seeding')
    process.exit(1)
  }

  const pg = postgres(url, { max: 1 })
  const db = drizzle(pg, { schema })

  try {
    // ─── VARK questions ───
    console.log(`Seeding ${varkQuestions.length} VARK questions…`)
    for (const q of varkQuestions) {
      await db
        .insert(schema.varkQuestion)
        .values({
          id: q.id,
          prompt: q.prompt,
          context: q.context,
          options: q.options as unknown as typeof schema.varkQuestion.$inferInsert.options,
          sortOrder: q.sortOrder,
        })
        .onConflictDoUpdate({
          target: schema.varkQuestion.id,
          set: {
            prompt: q.prompt,
            context: q.context,
            options: q.options as unknown as typeof schema.varkQuestion.$inferInsert.options,
            sortOrder: q.sortOrder,
          },
        })
    }
    console.log('✓ VARK questions seeded')

    // ─── Tier limits ───
    console.log(`Seeding ${tierLimits.length} tier limits…`)
    for (const tl of tierLimits) {
      await db
        .insert(schema.tierLimit)
        .values(tl)
        .onConflictDoUpdate({
          target: [schema.tierLimit.tier, schema.tierLimit.feature],
          set: {
            dailyLimit: tl.dailyLimit,
            monthlyLimit: tl.monthlyLimit,
            updatedAt: sql`now()`,
          },
        })
    }
    console.log('✓ Tier limits seeded')

    // ─── Feature flags ───
    console.log(`Seeding ${featureFlags.length} feature flags…`)
    for (const ff of featureFlags) {
      await db
        .insert(schema.featureFlag)
        .values(ff)
        .onConflictDoUpdate({
          target: schema.featureFlag.name,
          set: {
            enabled: ff.enabled,
            description: ff.description,
            conditionsJson: ff.conditionsJson,
            updatedAt: sql`now()`,
          },
        })
    }
    console.log('✓ Feature flags seeded')

    console.log('\n✓ Seed complete')
  } finally {
    await pg.end()
  }
}

main().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
