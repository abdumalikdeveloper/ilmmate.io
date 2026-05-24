/**
 * Client-side environment variables.
 *
 * Only NEXT_PUBLIC_* vars are accessible in the browser. Server vars must
 * never appear here — that would leak secrets into the JS bundle.
 *
 * Use this in any code path that runs on the client (Client Components,
 * client-only utilities).
 */

import { createEnv } from '@t3-oss/env-nextjs'
import { z } from 'zod'

export const clientEnv = createEnv({
  client: {
    NEXT_PUBLIC_WEB_URL: z.string().url().default('http://localhost:3000'),
    NEXT_PUBLIC_APP_URL: z.string().url().default('http://localhost:3001'),
    NEXT_PUBLIC_FILES_URL: z.string().url().default('https://files.ilmmate.io'),

    NEXT_PUBLIC_POSTHOG_KEY: z.string().optional(),
    NEXT_PUBLIC_POSTHOG_HOST: z.string().url().default('https://eu.i.posthog.com'),

    /** Whether Telegram login (OTP via bot) is available — UI flag. */
    NEXT_PUBLIC_TELEGRAM_AUTH_ENABLED: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),

    /** Whether Google sign-in is available — UI flag only. Server gates by env. */
    NEXT_PUBLIC_GOOGLE_AUTH_ENABLED: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),

    /** Controls whether free-tier limits are shown to users (DECISIONS.md §0). */
    NEXT_PUBLIC_LIMITS_VISIBLE: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),
  },
  // Next.js inlines NEXT_PUBLIC_ vars at build time — they're available via process.env
  experimental__runtimeEnv: {
    NEXT_PUBLIC_WEB_URL: process.env.NEXT_PUBLIC_WEB_URL,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_FILES_URL: process.env.NEXT_PUBLIC_FILES_URL,
    NEXT_PUBLIC_POSTHOG_KEY: process.env.NEXT_PUBLIC_POSTHOG_KEY,
    NEXT_PUBLIC_POSTHOG_HOST: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    NEXT_PUBLIC_TELEGRAM_AUTH_ENABLED:
      process.env.NEXT_PUBLIC_TELEGRAM_AUTH_ENABLED,
    NEXT_PUBLIC_GOOGLE_AUTH_ENABLED: process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED,
    NEXT_PUBLIC_LIMITS_VISIBLE: process.env.NEXT_PUBLIC_LIMITS_VISIBLE,
  },
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
})

export type ClientEnv = typeof clientEnv
