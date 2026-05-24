import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { auth } from '@ilmmate/auth/server'
import { resolvePostLoginRedirect } from '@ilmmate/auth/post-login'

/**
 * /auth/post-login — OAuth landing router.
 *
 * Google (and any future OAuth provider) sets this as its callbackURL.
 * After Better-Auth completes the OAuth dance and sets the session, the
 * browser lands here. We read the session server-side and forward to the
 * right place:
 *
 *   - no learningStyleJson  → /onboarding/welcome
 *   - has it (or skipped)   → /dashboard
 *
 * This keeps the onboarding rule identical across Telegram and Google.
 */
export const dynamic = 'force-dynamic'

export default async function PostLoginPage() {
  const session = await auth.api.getSession({ headers: await headers() })

  if (!session?.user) {
    redirect('/login')
  }

  const dest = await resolvePostLoginRedirect(session.user.id)
  redirect(dest)
}
