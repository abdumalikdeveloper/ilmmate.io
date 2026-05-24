'use client'

import { usePathname } from 'next/navigation'
import { trpc } from '@/lib/trpc'
import { IconMenu, IconStreak } from '@/components/icons'
import { NotificationBell } from '@/components/notification-bell'

/**
 * Top bar — visible on every page above content.
 *
 * Brand style:
 *   - bg-cream (no card surface, blends with page)
 *   - Mobile hamburger (left)
 *   - Page title in mono uppercase tracking — same as section headers
 *   - Right: streak (symbolic icon, not emoji) + Nur level
 *
 * Heights and paddings match content rhythm.
 */

type Props = {
  onOpenSidebar: () => void
}

const TITLES: Record<string, string> = {
  '/dashboard': 'Bosh sahifa',
  '/today': 'Bugungi navbat',
  '/materials': 'Javon',
  '/explore': 'Kutubxona',
  '/roadmap': "Yo'l xaritasi",
  '/roadmaps-public': 'Ommaviy rejalar',
  '/classes': 'Sinflar',
  '/feed': 'Faollik',
  '/leaderboard': 'Reyting',
  '/buddies': 'Hamrohlar',
  '/messages': 'Xabarlar',
  '/streak-buddies': 'Streak guruhlari',
  '/challenges': 'Musobaqalar',
  '/mistakes': 'Xatolar daftari',
  '/saved': 'Saqlangan',
  '/practice': 'Tezkor mashq',
  '/profile': 'Profil',
}

function pageTitle(pathname: string): string {
  if (TITLES[pathname]) return TITLES[pathname]
  const candidates = Object.keys(TITLES)
    .filter((p) => pathname.startsWith(p + '/'))
    .sort((a, b) => b.length - a.length)
  if (candidates[0]) return TITLES[candidates[0]]
  return ''
}

export function AppTopbar({ onOpenSidebar }: Props) {
  const pathname = usePathname()
  const title = pageTitle(pathname)
  const nurQuery = trpc.nur.getStatus.useQuery(undefined, {
    refetchInterval: 60_000,
  })
  const streakQuery = trpc.stats.getStreak.useQuery(undefined, {
    refetchInterval: 60_000,
  })

  return (
    <header className="sticky top-0 z-30 h-[60px] bg-cream border-b border-border flex items-center justify-between px-5 lg:px-8">
      {/* Left: mobile hamburger + page title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Menyu"
          className="lg:hidden -ml-2 p-2 text-ink-soft hover:text-ink transition-colors"
        >
          <IconMenu />
        </button>
        {title && (
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
            {title}
          </p>
        )}
      </div>

      {/* Right: streak + Nur + notifications */}
      <div className="flex items-center gap-4">
        {streakQuery.data && streakQuery.data.currentStreak > 0 ? (
          <div className="hidden sm:flex items-center gap-1.5 text-orange">
            <IconStreak className="w-4 h-4" />
            <span className="font-mono text-[12px] tabular-nums font-medium">
              {streakQuery.data.currentStreak}
            </span>
          </div>
        ) : null}
        {nurQuery.data ? (
          <div className="flex items-center gap-2">
            <span
              className="inline-block w-2 h-2 rounded-full"
              style={{
                backgroundColor:
                  nurQuery.data.level?.color ?? 'var(--color-green-mid)',
              }}
            />
            <span className="font-mono text-[12px] tabular-nums text-ink">
              {nurQuery.data.balance}
              <span className="text-ink-soft ml-1">Nur</span>
            </span>
          </div>
        ) : null}
        <NotificationBell />
      </div>
    </header>
  )
}
