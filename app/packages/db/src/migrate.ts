/**
 * Migration runner. Run with `pnpm db:migrate`.
 *
 * Uses DATABASE_DIRECT_URL (session pooler) because transaction pooling
 * doesn't support DDL.
 */

import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

async function main() {
  const url = process.env.DATABASE_DIRECT_URL ?? process.env.DATABASE_URL
  if (!url) {
    console.error('DATABASE_DIRECT_URL (or DATABASE_URL) is required for migrations')
    process.exit(1)
  }

  const pg = postgres(url, { max: 1 })
  const db = drizzle(pg)

  console.log('Running migrations…')
  await migrate(db, { migrationsFolder: './migrations' })
  console.log('✓ Migrations complete')

  await pg.end()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
