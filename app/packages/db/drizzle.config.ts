import type { Config } from 'drizzle-kit'

/**
 * Drizzle Kit configuration.
 *
 * Uses the DIRECT database URL (port 5432 via session pooler) for migrations
 * because transaction-mode pooling (port 6543) doesn't support DDL statements
 * needed by migrations.
 */
export default {
  schema: './src/schema/index.ts',
  out: './migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_DIRECT_URL ?? process.env.DATABASE_URL ?? '',
  },
  verbose: true,
  strict: true,
  // We enable pgvector at the migration level, not via Drizzle Kit
  // extensionsFilters: ['vector'],
} satisfies Config
