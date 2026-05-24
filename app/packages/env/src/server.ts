/**
 * Server-side environment variables.
 *
 * Validated at build time via Zod. If any required variable is missing,
 * the build fails with a clear error — no silent undefined references in
 * production.
 *
 * Pattern: server vars (no NEXT_PUBLIC_ prefix) accessed only in server
 * code (route handlers, RSC, server actions, tRPC procedures). Importing
 * this file in a Client Component will throw at build time.
 *
 * Reference: DECISIONS.md §0 (cost ceilings) and .env.example v0.3.
 */

import { createEnv } from '@t3-oss/env-nextjs'
import { z } from 'zod'

export const serverEnv = createEnv({
  server: {
    // ─── Node ───
    NODE_ENV: z.enum(['development', 'staging', 'production']).default('development'),

    // ─── Database (Supabase + Supavisor) ───
    DATABASE_URL: z.string().url(),
    DATABASE_DIRECT_URL: z.string().url(),

    // ─── Supabase (server-only keys) ───
    SUPABASE_URL: z.string().url(),
    SUPABASE_ANON_KEY: z.string().min(1),
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),

    // ─── Auth (Better-Auth) ───
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.string().url(),
    SESSION_COOKIE_DOMAIN: z.string().optional(),

    // ─── OAuth (optional — Phase 3 v1 doesn't enable these) ───
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),

    // ─── Telegram bots ───
    TELEGRAM_BOT_TOKEN: z.string().optional(),
    TELEGRAM_BOT_USERNAME: z.string().optional(),
    TELEGRAM_WEBHOOK_SECRET: z.string().optional(),
    TELEGRAM_ALERTS_BOT_TOKEN: z.string().optional(),
    TELEGRAM_ALERTS_CHAT_ID: z.string().optional(),

    // ─── Cron / scheduled jobs ───
    CRON_SECRET: z.string().optional(),

    // ─── AI providers ───
    GOOGLE_AI_API_KEY: z.string().optional(),
    ANTHROPIC_API_KEY: z.string().optional(),
    VOYAGE_API_KEY: z.string().optional(),
    OPENAI_API_KEY: z.string().optional(),
    OPENAI_DAILY_SPEND_CAP_USD: z.coerce.number().default(10),

    // ─── Storage (Cloudflare R2) ───
    R2_ACCOUNT_ID: z.string().optional(),
    R2_ACCESS_KEY_ID: z.string().optional(),
    R2_SECRET_ACCESS_KEY: z.string().optional(),
    R2_BUCKET_NAME: z.string().default('ilmmate-uploads'),
    R2_PUBLIC_BUCKET_URL: z.string().url().optional(),
    FILE_ACCESS_HMAC_SECRET: z.string().optional(),

    // ─── Redis (Upstash) ───
    REDIS_URL: z.string().optional(),
    UPSTASH_REDIS_REST_URL: z.string().url().optional(),
    UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
    UPSTASH_RATELIMIT_PREFIX: z.string().default('ilmmate-dev'),

    // ─── Email (Resend) ───
    RESEND_API_KEY: z.string().optional(),
    RESEND_FROM_EMAIL: z.string().default('ilmmate <noreply@ilmmate.io>'),
    RESEND_REPLY_TO: z.string().default('support@ilmmate.io'),

    // ─── Observability ───
    SENTRY_DSN_WEB: z.string().optional(),
    SENTRY_DSN_APP: z.string().optional(),
    SENTRY_AUTH_TOKEN: z.string().optional(),
    BETTERSTACK_HEARTBEAT_URL: z.string().optional(),

    // ─── Processor service (Phase 5+) ───
    PROCESSOR_SERVICE_URL: z.string().url().optional(),
    PROCESSOR_SERVICE_TOKEN: z.string().optional(),

    // ─── Feature flag overrides (emergency only) ───
    EMERGENCY_AI_DISABLE: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),

    // ─── Cost ceilings (circuit breakers) ───
    MONTHLY_AI_BUDGET_USD: z.coerce.number().default(700),
    DAILY_AI_BUDGET_USD: z.coerce.number().default(25),
    COST_ALERT_THRESHOLD_PCT: z.coerce.number().default(80),
  },
  // Map process.env to validated schema
  experimental__runtimeEnv: process.env,
  // Skip validation in CI/test environments
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
})

export type ServerEnv = typeof serverEnv
