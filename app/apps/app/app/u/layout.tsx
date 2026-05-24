/**
 * Public profile route — accessible without auth.
 * Minimal branding bar; the top-right link adapts to auth state:
 *   - logged in  → "Bosh sahifa" (/dashboard)
 *   - logged out → "Kirish" (/login)
 */

import Link from 'next/link'
import { headers } from 'next/headers'
import { auth } from '@ilmmate/auth/server'

export default async function PublicProfileLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth.api.getSession({ headers: await headers() })
  const isLoggedIn = !!session?.user

  return (
    <>
      {/* Minimal branding bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-cream/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <Link
            href={isLoggedIn ? '/dashboard' : '/'}
            className="inline-flex items-center gap-2 font-display text-[18px] text-green-mid no-underline"
          >
            <span aria-hidden className="h-2 w-2 rounded-full bg-orange" />
            ilmmate
          </Link>
          <Link
            href={isLoggedIn ? '/dashboard' : '/login'}
            className="text-[13px] text-ink-muted hover:text-ink no-underline"
          >
            {isLoggedIn ? 'Bosh sahifa' : 'Kirish'}
          </Link>
        </div>
      </header>
      {children}
    </>
  )
}
