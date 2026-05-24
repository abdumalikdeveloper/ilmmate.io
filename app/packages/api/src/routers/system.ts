/**
 * System router — read-only access to feature flags and tier limits.
 *
 * Used by the client to determine whether to show/hide UI (e.g. premium
 * upsell, social features tab). Admin mutations land in Phase 6+.
 */

import { z } from 'zod'
import { eq } from '@ilmmate/db'
import { featureFlag, tierLimit } from '@ilmmate/db/schema'
import { router, publicProcedure } from '../trpc'

export const systemRouter = router({
  /** All flags. Cached client-side via React Query. */
  getFeatureFlags: publicProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.query.featureFlag.findMany()
    // Return as a name→enabled map for ergonomic client checks
    return Object.fromEntries(rows.map((r) => [r.name, r.enabled])) as Record<
      string,
      boolean
    >
  }),

  /** Tier limits for a given tier. Used by the rate limiter and UI quotas. */
  getTierLimits: publicProcedure
    .input(z.object({ tier: z.enum(['free', 'premium']) }))
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db.query.tierLimit.findMany({
        where: eq(tierLimit.tier, input.tier),
      })
      return rows
    }),
})
