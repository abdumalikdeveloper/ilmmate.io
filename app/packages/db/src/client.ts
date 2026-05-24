/**
 * Drizzle database client.
 *
 * Uses `postgres` (node-postgres alternative) with prepared statements
 * disabled, which is required when connecting via Supavisor's
 * transaction-mode pooler (port 6543).
 *
 * Singleton pattern — exporting `db` and `pg` once across the runtime
 * prevents connection storms in dev with Next.js hot reload.
 *
 * Per DECISIONS.md §6:
 *  - Use DATABASE_URL (transaction pooler) for runtime queries
 *  - Use DATABASE_DIRECT_URL for migrations (in migrate.ts)
 */

import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { serverEnv } from '@ilmmate/env/server'
import * as schema from './schema'

// Dev HMR can re-import this module; we cache on globalThis to avoid leaks.
const globalForDb = globalThis as unknown as {
  __ilmmate_pg?: ReturnType<typeof postgres>
  __ilmmate_db?: ReturnType<typeof drizzle<typeof schema>>
}

function createClient() {
  // Transaction-mode pooler — prepare must be disabled
  return postgres(serverEnv.DATABASE_URL, {
    prepare: false,
    // Keep connections tight at the app layer; Supavisor handles real pooling
    max: 1,
    idle_timeout: 20,
    connect_timeout: 10,
    // Tighten transaction timeouts to fail fast on bad queries
    transform: { undefined: null },
  })
}

export const pg = globalForDb.__ilmmate_pg ?? createClient()
export const db =
  globalForDb.__ilmmate_db ??
  drizzle(pg, {
    schema,
    // Disable logging in production; helpful in development
    logger: serverEnv.NODE_ENV === 'development',
  })

if (serverEnv.NODE_ENV !== 'production') {
  globalForDb.__ilmmate_pg = pg
  globalForDb.__ilmmate_db = db
}

export type Db = typeof db
export { schema }
