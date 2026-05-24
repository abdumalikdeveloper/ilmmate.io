'use client'

import { usePathname } from 'next/navigation'
import { trpc } from '@/lib/trpc'

/**
 * Topbar — page title + streak pill + hamburger (mobile only).
 *
 * Title is auto-derived from pathname. Streak pill shows current_streak
 * from user profile. Always visible across all authenticated pages.
 */

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Bosh sahifa',
  '/today': 'Bugungi navbat',
  '/materials': 'Javon',
  '/explore': 'Kutubxona',
  '/roadmap': "Yo'l xaritasi",
  '/roadmaps-public': 'Ommaviy rejalar',
  '/practice': 'Tezkor mashq',
  '/saved': 'Saqlangan',
  '/mistakes': 'Xatolar daftari',
  '/classes': 'Sinflar',
  '/buddies': 'Hamrohlar',
  '/messages': 'Xabarlar',
  '/streak-buddies': 'Streak guruhlari',
  '/challenges': 'Musobaqalar',
  '/feed': 'Faollik',
  '/leaderboard': 'Reyting',
}

function titleForPath(pathname: string): string {
  // Exact match
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname]

  // Match prefix (e.g. /materials/abc → Javon)
  for (const [route, title] of Object.entries(ROUTE_TITLES)) {
    if (pathname.startsWith(route + '/')) return title
  }
  return ''
}

export function Topbar({
  onHamburgerClick,
}: {
  onHamburgerClick: () => void
}) {
  const pathname = usePathname()
  const title = titleForPath(pathname)
  const meQuery = trpc.user.me.useQuery(undefined, { staleTime: 60_000 })
  const streak = meQuery.data?.currentStreak ?? 0

  return (
    <header
      className="sticky top-0 z-20 flex items-center justify-between h-[58px] px-5 lg:px-7"
      style={{
        background: 'var(--color-cream)',
        borderBottom: '1px solid var(--color-border)',
      }}
    >
      {/* Left — hamburger (mobile) + title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onHamburgerClick}
          aria-label="Menyu"
          className="lg:hidden w-9 h-9 rounded-[var(--radius-sm)] border border-border bg-cream flex items-center justify-center hover:bg-surface transition-colors"
        >
          <span className="block w-4 h-[2px] bg-ink relative before:absolute before:left-0 before:-top-1.5 before:w-4 before:h-[2px] before:bg-ink after:absolute after:left-0 after:top-1.5 after:w-4 after:h-[2px] after:bg-ink" />
        </button>

        {title ? (
          <h1 className="font-display text-[20px] text-ink leading-none truncate">
            {title}
          </h1>
        ) : null}
      </div>

      {/* Right — streak pill */}
      <div className="flex items-center gap-2">
        {streak > 0 ? (
          <div
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill"
            style={{
              background: 'var(--color-yellow)',
              border: '1px solid rgba(255,160,46,0.3)',
              color: '#7A4A00',
            }}
          >
            <span className="text-[12px]">🔥</span>
            <span className="font-mono text-[11px] font-semibold tabular-nums">
              {streak} kun
            </span>
          </div>
        ) : null}
      </div>
    </header>
  )
}
