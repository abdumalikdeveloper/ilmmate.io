import type { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { auth } from '@ilmmate/auth/server'
import { AppShell } from '@/components/app-shell'
import { PomodoroTimer } from '@/components/pomodoro-timer'
import { NavProgress } from '@/components/nav-progress'

/**
 * Authenticated route group layout.
 *
 * Server-side: validates session, redirects to /signup if missing.
 * Renders:
 *   - <NavProgress />   — thin green progress bar on route changes
 *   - <AppShell />      — sidebar + topbar wrapper
 *   - <PomodoroTimer /> — floating bottom-right
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() })

  if (!session?.user) {
    redirect('/signup')
  }

  const u = session.user
  return (
    <>
      <NavProgress />
      <AppShell
        user={{
          id: u.id,
          name: u.name,
          email: u.email,
          image: u.image ?? null,
        }}
      >
        {children}
      </AppShell>
      <PomodoroTimer />
    </>
  )
}
