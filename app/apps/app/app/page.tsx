import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { auth } from '@ilmmate/auth/server'

/**
 * Root route — server-side session check + redirect.
 *
 * Authenticated → /dashboard
 * Unauthenticated → /signup
 *
 * The middleware also handles this, but doing it server-side here gives a
 * cleaner first-paint (no flash of intermediate UI). Both paths converge.
 */
export default async function RootPage() {
  const session = await auth.api.getSession({ headers: await headers() })

  if (session?.user) {
    redirect('/dashboard')
  }
  redirect('/signup')
}
