/**
 * Permission helpers — role/tier checks used by tRPC procedures.
 *
 * Phase 3 v1: only tier checks (free vs premium). Roles (admin, moderator)
 * come in Phase 6+ when the admin panel ships.
 */

import type { User } from '@ilmmate/db/schema'

export function isPremium(user: Pick<User, 'tier' | 'tierExpiresAt'>): boolean {
  if (user.tier !== 'premium') return false
  if (!user.tierExpiresAt) return false
  return user.tierExpiresAt > new Date()
}

export function isFree(user: Pick<User, 'tier'>): boolean {
  return user.tier === 'free'
}

/** Hot-reloadable resolution: free vs premium. Premium expired falls back to free. */
export function effectiveTier(
  user: Pick<User, 'tier' | 'tierExpiresAt'>,
): 'free' | 'premium' {
  return isPremium(user) ? 'premium' : 'free'
}
