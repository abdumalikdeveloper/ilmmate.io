#!/usr/bin/env node
/**
 * Backfill: set email_verified = true for all existing users.
 *
 * Why: account linking (email/password ↔ Google) only auto-links when the
 * existing user's email is verified. New users get emailVerified: true via
 * the databaseHooks in auth/server.ts, but users created before that change
 * still have false. This one-off script fixes them.
 *
 * Run once:
 *   pnpm --filter @ilmmate/db exec tsx ../../scripts/verify-existing-emails.ts
 * or from repo root after adding a script entry:
 *   pnpm tsx scripts/verify-existing-emails.ts
 */

import { db, eq } from '@ilmmate/db'
import { user as userTable } from '@ilmmate/db/schema'

async function main() {
  const result = await db
    .update(userTable)
    .set({ emailVerified: true })
    .where(eq(userTable.emailVerified, false))
    .returning({ id: userTable.id, email: userTable.email })

  console.log(`Updated ${result.length} user(s) to emailVerified = true`)
  for (const u of result) {
    console.log(`  - ${u.email}`)
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
