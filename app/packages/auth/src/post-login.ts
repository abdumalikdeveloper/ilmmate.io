/**
 * Post-login redirect resolution.
 *
 * Shared by every auth entry point (Telegram OTP, Google OAuth, and the
 * email/password flow if it wants it). Centralizes the rule:
 *
 *   - learningStyleJson is set  → user has done (or skipped) VARK → /dashboard
 *   - learningStyleJson is null → send to onboarding → /onboarding/welcome
 *
 * Note on "skip": when a user skips VARK we still persist a sentinel into
 * learningStyleJson (e.g. {"skipped":true}) so they are NOT funneled back
 * into onboarding on the next login. A truly null value means the user
 * has never been through onboarding at all.
 *
 * Profile data (age/role/city/...) is intentionally NOT gated here. The
 * onboarding profile step itself decides whether to skip ahead to the
 * dashboard based on whether any profile field is filled.
 */

import { db, eq } from '@ilmmate/db'
import { user as userTable } from '@ilmmate/db/schema'

export async function resolvePostLoginRedirect(
  userId: string,
): Promise<string> {
  const u = await db.query.user.findFirst({
    where: eq(userTable.id, userId),
    columns: { learningStyleJson: true },
  })

  // Never been through onboarding → start it
  if (!u || u.learningStyleJson == null) {
    return '/onboarding/welcome'
  }

  // Has VARK result (or a skip sentinel) → straight to dashboard
  return '/dashboard'
}
