'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { signOut } from '@ilmmate/auth/client'
import { trpc } from '@/lib/trpc'

/**
 * Sidebar — primary navigation for the authenticated app.
 *
 * Layout:
 *   - Logo at top
 *   - User card with Nur progress
 *   - Sections: Asosiy / O'rganish / Jamoa / Faollik
 *   - Footer: Sign out
 *
 * Responsive: collapses to mobile drawer below `lg` breakpoint.
 * State syncs via prop from parent layout (we lift `mobileOpen` to make
 * the hamburger button reachable from Topbar).
 */

type Item = {
  href: string
  label: string
  icon: string // symbolic glyph
  badge?: 'unread' | number
}

type Section = {
  title: string
  items: Item[]
}

export function Sidebar({
  mobileOpen,
  onMobileClose,
}: {
  mobileOpen: boolean
  onMobileClose: () => void
}) {
  const pathname = usePathname()
  const router = useRouter()
  const meQuery = trpc.user.me.useQuery(undefined, { staleTime: 60_000 })
  const nurStatusQuery = trpc.nur.getStatus.useQuery(undefined, {
    staleTime: 60_000,
  })
  const unreadQuery = trpc.buddy.unreadCount.useQuery(undefined, {
    refetchInterval: 60_000,
  })

  const sections: Section[] = [
    {
      title: 'Asosiy',
      items: [
        { href: '/dashboard', label: 'Bosh sahifa', icon: '◐' },
        { href: '/today', label: 'Bugungi navbat', icon: '◑' },
      ],
    },
    {
      title: "O'rganish",
      items: [
        { href: '/materials', label: 'Javon', icon: '▤' },
        { href: '/explore', label: 'Kutubxona', icon: '◍' },
        { href: '/roadmap', label: "Yo'l xaritasi", icon: '☷' },
        { href: '/roadmaps-public', label: 'Ommaviy rejalar', icon: '◎' },
        { href: '/practice', label: 'Tezkor mashq', icon: '✦' },
        { href: '/saved', label: 'Saqlangan', icon: '∑' },
        { href: '/mistakes', label: 'Xatolar daftari', icon: '⚠' },
      ],
    },
    {
      title: 'Jamoa',
      items: [
        { href: '/classes', label: 'Sinflar', icon: '◉' },
        { href: '/buddies', label: 'Hamrohlar', icon: '✧' },
        {
          href: '/messages',
          label: 'Xabarlar',
          icon: '✉',
          badge:
            (unreadQuery.data ?? 0) > 0 ? unreadQuery.data : undefined,
        },
        { href: '/streak-buddies', label: 'Streak guruhlari', icon: '⚐' },
        { href: '/challenges', label: 'Musobaqalar', icon: '⚑' },
      ],
    },
    {
      title: 'Faollik',
      items: [
        { href: '/feed', label: 'Faollik', icon: '≋' },
        { href: '/leaderboard', label: 'Reyting', icon: '☉' },
      ],
    },
  ]

  // Close mobile drawer when route changes
  useEffect(() => {
    onMobileClose()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  const handleSignOut = async () => {
    await signOut()
    router.push('/signin')
  }

  const user = meQuery.data
  const nurStatus = nurStatusQuery.data
  const nurProgress = nurStatus
    ? Math.round((nurStatus.progressToNext ?? 0) * 100)
    : 0

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen ? (
        <button
          type="button"
          aria-label="Yopish"
          onClick={onMobileClose}
          className="lg:hidden fixed inset-0 z-30 bg-ink/50 backdrop-blur-sm"
        />
      ) : null}

      <aside
        className={[
          'fixed lg:sticky top-0 left-0 z-40 h-screen w-[240px] flex flex-col',
          'transition-transform duration-200 ease-out',
          mobileOpen
            ? 'translate-x-0'
            : '-translate-x-full lg:translate-x-0',
        ].join(' ')}
        style={{ background: '#1A1A0F' }}
      >
        {/* Logo */}
        <div
          className="flex items-center gap-2.5 px-5 py-5"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
        >
          <span
            className="inline-block w-2 h-2 rounded-full"
            style={{
              background: 'var(--color-orange)',
              animation: 'pulse-dot 2.4s ease-in-out infinite',
            }}
          />
          <Link
            href="/dashboard"
            className="font-display text-[20px] text-cream no-underline"
          >
            ilmmate
          </Link>
        </div>

        {/* User card */}
        {user ? (
          <Link
            href={`/u/${user.username}`}
            className="px-4 py-3.5 flex items-center gap-3 no-underline transition-colors hover:bg-white/[0.03]"
            style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
          >
            <div
              className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center font-display text-[14px] text-cream"
              style={{
                background: nurStatus
                  ? `linear-gradient(135deg, ${nurStatus.level.color}, var(--color-green-deep))`
                  : 'var(--color-green-mid)',
              }}
            >
              {(user.name ?? user.username ?? '?').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-display text-[13px] text-cream leading-tight truncate">
                {user.name ?? user.username}
              </p>
              <p
                className="font-mono text-[10px] tabular-nums leading-tight mt-0.5"
                style={{ color: 'rgba(255,255,255,0.4)' }}
              >
                {nurStatus
                  ? `${nurStatus.level.name} · ${nurStatus.balance} Nur`
                  : '...'}
              </p>
              {nurStatus && nurStatus.next ? (
                <div
                  className="h-[2px] rounded-pill mt-1.5"
                  style={{ background: 'rgba(255,255,255,0.1)' }}
                >
                  <div
                    className="h-full rounded-pill transition-all"
                    style={{
                      width: `${nurProgress}%`,
                      background: nurStatus.level.color,
                    }}
                  />
                </div>
              ) : null}
            </div>
          </Link>
        ) : null}

        {/* Sections */}
        <nav className="flex-1 overflow-y-auto py-2 sidebar-scroll">
          {sections.map((section) => (
            <div key={section.title} className="mt-2 first:mt-0">
              <p
                className="px-4 pt-2 pb-1 font-mono text-[9px] uppercase tracking-[0.14em]"
                style={{ color: 'rgba(255,255,255,0.25)' }}
              >
                {section.title}
              </p>
              {section.items.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== '/dashboard' &&
                    pathname.startsWith(item.href))
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={[
                      'mx-2 my-0.5 flex items-center gap-3 rounded-[8px] px-3 py-2 no-underline transition-colors',
                      active ? 'sb-active' : 'sb-inactive',
                    ].join(' ')}
                  >
                    <span
                      className="shrink-0 w-5 text-center font-display text-[15px] leading-none"
                      aria-hidden
                    >
                      {item.icon}
                    </span>
                    <span className="flex-1 text-[13px]">{item.label}</span>
                    {item.badge ? (
                      <span
                        className="font-mono text-[9px] tabular-nums px-1.5 py-0.5 rounded-pill"
                        style={{
                          background: 'rgba(255,160,46,0.2)',
                          color: 'var(--color-orange)',
                        }}
                      >
                        {typeof item.badge === 'number' ? item.badge : '●'}
                      </span>
                    ) : null}
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div
          className="px-3 py-3 mt-auto"
          style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
        >
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 rounded-[8px] px-3 py-2 transition-colors sb-inactive"
          >
            <span
              className="shrink-0 w-5 text-center font-display text-[15px] leading-none"
              aria-hidden
            >
              ⇥
            </span>
            <span className="text-[13px]">Chiqish</span>
          </button>
        </div>

        <style>{`
          @keyframes pulse-dot {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.5); opacity: 0.7; }
          }
          .sb-inactive {
            color: rgba(255,255,255,0.55);
          }
          .sb-inactive:hover {
            background: rgba(255,255,255,0.05);
            color: rgba(255,255,255,0.85);
          }
          .sb-active {
            background: var(--color-green-mid);
            color: #fff;
            font-weight: 500;
          }
          .sb-active:hover {
            background: var(--color-green-mid);
          }
          .sidebar-scroll::-webkit-scrollbar { width: 0; }
          .sidebar-scroll { scrollbar-width: none; }
        `}</style>
      </aside>
    </>
  )
}
