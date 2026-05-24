'use client'

import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { authClient } from '@ilmmate/auth/client'
import { AppSidebar } from '@/components/app-sidebar'
import { AppTopbar } from '@/components/app-topbar'

const STORAGE_KEY = 'ilmmate:sidebar-collapsed'

/**
 * Client-side shell — manages mobile drawer + collapsed state.
 *
 * Layout:
 *   - lg+: fixed sidebar (240px or 64px when collapsed), content offset accordingly
 *   - <lg: sidebar hidden, slide-in drawer via hamburger
 *
 * Collapsed state persists to localStorage. To avoid hydration mismatch,
 * initial render is always "expanded"; we read from localStorage in useEffect
 * and update state after mount.
 */
type Props = {
  children: ReactNode
  user: {
    id: string
    name?: string | null
    image?: string | null
    email: string
  }
}

export function AppShell({ children, user }: Props) {
  const router = useRouter()
  const [sidebarOpen, setSidebarOpen] = useState(false) // mobile drawer
  const [collapsed, setCollapsed] = useState(false) // desktop collapsed

  // Hydrate from localStorage after mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored === '1') setCollapsed(true)
    } catch {
      // ignore (SSR or private mode)
    }
  }, [])

  const toggleCollapsed = () => {
    setCollapsed((c) => {
      const next = !c
      try {
        localStorage.setItem(STORAGE_KEY, next ? '1' : '0')
      } catch {
        // ignore
      }
      return next
    })
  }

  const handleSignOut = async () => {
    try {
      await authClient.signOut()
      router.push('/login')
      router.refresh()
    } catch (err) {
      console.error('signOut failed', err)
    }
  }

  return (
    <div className="min-h-screen bg-cream">
      <AppSidebar
        user={user}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onSignOut={handleSignOut}
        collapsed={collapsed}
        onToggleCollapsed={toggleCollapsed}
      />
      <ContentArea collapsed={collapsed}>
        <AppTopbar onOpenSidebar={() => setSidebarOpen(true)} />
        <main>{children}</main>
      </ContentArea>
    </div>
  )
}

/**
 * Content wrapper that offsets by sidebar width on desktop.
 * Uses inline style for the dynamic width so Tailwind JIT doesn't have
 * to handle arbitrary values.
 */
function ContentArea({
  collapsed,
  children,
}: {
  collapsed: boolean
  children: ReactNode
}) {
  const [isDesktop, setIsDesktop] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const update = () => setIsDesktop(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  const paddingLeft = isDesktop ? (collapsed ? 64 : 240) : 0

  return (
    <div
      className="transition-[padding] duration-200 ease-out"
      style={{ paddingLeft }}
    >
      {children}
    </div>
  )
}
