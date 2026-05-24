/**
 * Rate limiter — Upstash Ratelimit wrapper.
 *
 * Used in two layers:
 *   1. Per-IP for unauthenticated endpoints (signup, password reset)
 *   2. Per-user for authenticated AI generation endpoints (Phase 5+)
 *
 * If UPSTASH env vars are missing (local dev without Redis), this becomes
 * a no-op — every request "passes". This keeps dev frictionless while
 * production stays protected.
 */

import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'
import { serverEnv } from '@ilmmate/env/server'

const redis = (() => {
  if (!serverEnv.UPSTASH_REDIS_REST_URL || !serverEnv.UPSTASH_REDIS_REST_TOKEN) {
    return null
  }
  return new Redis({
    url: serverEnv.UPSTASH_REDIS_REST_URL,
    token: serverEnv.UPSTASH_REDIS_REST_TOKEN,
  })
})()

type LimiterKind = 'ip' | 'user' | 'mutation'

const limiters: Record<LimiterKind, Ratelimit | null> = {
  // For unauthenticated endpoints (signup, password reset). Strict.
  ip: redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(10, '1 m'),
        analytics: true,
        prefix: `${serverEnv.UPSTASH_RATELIMIT_PREFIX}:ip`,
      })
    : null,
  // For authenticated user actions. More lenient.
  user: redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(60, '1 m'),
        analytics: true,
        prefix: `${serverEnv.UPSTASH_RATELIMIT_PREFIX}:user`,
      })
    : null,
  // For state-changing mutations. Strict.
  mutation: redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(20, '1 m'),
        analytics: true,
        prefix: `${serverEnv.UPSTASH_RATELIMIT_PREFIX}:mut`,
      })
    : null,
}

export async function rateLimit(
  kind: LimiterKind,
  identifier: string,
): Promise<{ success: boolean; remaining: number; reset: number }> {
  const limiter = limiters[kind]

  // No Redis configured — pass through. Production should always configure this.
  if (!limiter) {
    return { success: true, remaining: -1, reset: 0 }
  }

  const result = await limiter.limit(identifier)
  return {
    success: result.success,
    remaining: result.remaining,
    reset: result.reset,
  }
}
