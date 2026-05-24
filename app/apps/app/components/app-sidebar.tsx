'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Avatar } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import {
  IconHome,
  IconToday,
  IconJavon,
  IconExplore,
  IconClasses,
  IconRoadmap,
  IconLeaderboard,
  IconFeed,
  IconStreak,
  IconChallenge,
  IconBuddy,
  IconMessages,
  IconRoadmapsPublic,
  IconMistakes,
  IconSaved,
  IconCompanion,
  IconLogout,
  IconSettings,
  IconClose,
} from '@/components/icons'

/**
 * Left sidebar — primary navigation.
 *
 *  - Brand style: `bg-surface` (#F0EEE3), differentiated from main `bg-cream`
 *  - Collapsible: 240px ↔ 64px, state persisted to localStorage (via parent)
 *  - Active: thin green left bar + soft green tint
 *  - Collapsed: icon-only with hover tooltip
 *  - Mobile: hidden by default, slide-in drawer
 */

type Props = {
  user: {
    id: string
    name?: string | null
    image?: string | null
    email: string
  }
  open: boolean
  onClose: () => void
  onSignOut: () => void
  collapsed: boolean
  onToggleCollapsed: () => void
}

type NavItem = {
  href: string
  label: string
  Icon: React.ComponentType<React.SVGProps<SVGSVGElement>>
  badge?: number
}

export function AppSidebar({
  user,
  open,
  onClose,
  onSignOut,
  collapsed,
  onToggleCollapsed,
}: Props) {
  const pathname = usePathname()
  const unreadQuery = trpc.buddy.unreadCount.useQuery(undefined, {
    refetchInterval: 30_000,
  })
  const nurQuery = trpc.nur.getStatus.useQuery(undefined, {
    refetchInterval: 60_000,
  })

  const unread = unreadQuery.data ?? 0
  const nur = nurQuery.data

  const groups: { title: string; items: NavItem[] }[] = [
    {
      title: "O'rganish",
      items: [
        { href: '/dashboard', label: 'Bosh sahifa', Icon: IconHome },
        { href: '/today', label: 'Bugungi navbat', Icon: IconToday },
        { href: '/companion', label: 'AI hamroh', Icon: IconCompanion },
        { href: '/materials', label: 'Javon', Icon: IconJavon },
        { href: '/roadmap', label: "Yo'l xaritasi", Icon: IconRoadmap },
        { href: '/mistakes', label: 'Xatolar daftari', Icon: IconMistakes },
        { href: '/saved', label: 'Saqlangan', Icon: IconSaved },
      ],
    },
    {
      title: 'Jamiyat',
      items: [
        { href: '/explore', label: 'Kutubxona', Icon: IconExplore },
        {
          href: '/roadmaps-public',
          label: 'Ommaviy rejalar',
          Icon: IconRoadmapsPublic,
        },
        { href: '/classes', label: 'Sinflar', Icon: IconClasses },
        { href: '/feed', label: 'Faollik', Icon: IconFeed },
        { href: '/leaderboard', label: 'Reyting', Icon: IconLeaderboard },
      ],
    },
    {
      title: 'Hamrohlik',
      items: [
        { href: '/buddies', label: 'Hamrohlar', Icon: IconBuddy },
        {
          href: '/messages',
          label: 'Xabarlar',
          Icon: IconMessages,
          badge: unread,
        },
        {
          href: '/streak-buddies',
          label: 'Streak guruhlari',
          Icon: IconStreak,
        },
        { href: '/challenges', label: 'Musobaqalar', Icon: IconChallenge },
      ],
    },
  ]

  const progressPct = Math.min(
    100,
    Math.max(0, Math.round((nur?.progressToNext ?? 0) * 100)),
  )

  // When on mobile (open prop drives drawer), always show expanded width
  const effectiveCollapsed = open ? false : collapsed
  const width = effectiveCollapsed ? 64 : 240

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className={[
          'lg:hidden fixed inset-0 z-40 bg-ink/20 backdrop-blur-[2px] transition-opacity duration-200',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        ].join(' ')}
        onClick={onClose}
      />

      <aside
        style={{ width }}
        className={[
          'fixed top-0 left-0 z-50 h-screen bg-surface border-r border-border',
          'flex flex-col',
          'transition-[transform,width] duration-200 ease-out',
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        ].join(' ')}
      >
        {/* Logo */}
        <div
          className={[
            'flex items-center gap-2 pt-6 pb-5 transition-all',
            effectiveCollapsed ? 'px-0 justify-center' : 'px-6',
          ].join(' ')}
        >
          <span
            className="inline-block w-1.5 h-1.5 rounded-full bg-orange flex-shrink-0"
            style={{ animation: 'pulse-soft 2.4s ease-in-out infinite' }}
          />
          {!effectiveCollapsed && (
            <Link
              href="/dashboard"
              className="font-display text-[22px] text-ink no-underline tracking-tight"
              onClick={onClose}
            >
              ilmmate
            </Link>
          )}
          {/* Mobile close button */}
          {open && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Yopish"
              className="lg:hidden ml-auto text-ink-soft hover:text-ink p-1"
            >
              <IconClose />
            </button>
          )}
        </div>

        {/* User card */}
        <Link
          href="/profile"
          onClick={onClose}
          className={[
            'mx-3 mb-3 rounded-[10px] transition-colors no-underline',
            effectiveCollapsed
              ? 'py-2 flex justify-center hover:bg-surface-card'
              : 'px-3 py-3 bg-surface-card hover:bg-cream',
          ].join(' ')}
          title={effectiveCollapsed ? user.name ?? user.email : undefined}
        >
          {effectiveCollapsed ? (
            <Avatar
              size="sm"
              name={user.name ?? user.email}
              src={user.image ?? undefined}
            />
          ) : (
            <>
              <div className="flex items-center gap-2.5">
                <Avatar
                  size="sm"
                  name={user.name ?? user.email}
                  src={user.image ?? undefined}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-[13px] text-ink truncate leading-tight">
                    {user.name ?? user.email.split('@')[0]}
                  </p>
                  <p className="font-mono text-[10px] text-ink-soft mt-0.5 tabular-nums truncate">
                    {nur?.level?.name ?? 'Uchqun'} · {nur?.balance ?? 0} Nur
                  </p>
                </div>
              </div>
              <div className="h-[2px] bg-border rounded-full mt-2.5 overflow-hidden">
                <div
                  className="h-full bg-green-mid rounded-full transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </>
          )}
        </Link>

        {/* Nav groups */}
        <nav
          className="flex-1 px-3 pb-3 overflow-y-auto overflow-x-hidden ilmmate-sidebar-scroll"
        >
          {groups.map((group, gi) => (
            <div key={group.title} className="mb-4">
              {effectiveCollapsed ? (
                gi > 0 && (
                  <div
                    aria-hidden
                    className="h-px bg-border mx-2 my-3"
                  />
                )
              ) : (
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-soft px-3 mb-1.5">
                  {group.title}
                </p>
              )}
              <ul className="space-y-px">
                {group.items.map((item) => {
                  const active =
                    pathname === item.href ||
                    (item.href !== '/dashboard' &&
                      pathname.startsWith(item.href + '/'))
                  return (
                    <NavLink
                      key={item.href}
                      item={item}
                      active={active}
                      collapsed={effectiveCollapsed}
                      onNavigate={onClose}
                    />
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom: collapse + logout */}
        <div className="border-t border-border p-3 space-y-px">
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={
              effectiveCollapsed ? 'Sidebarni ochish' : 'Sidebarni yopish'
            }
            className={[
              'hidden lg:flex w-full items-center gap-2.5 px-3 py-1.5 rounded-[8px]',
              'text-ink-soft hover:text-ink hover:bg-cream transition-colors',
              effectiveCollapsed ? 'justify-center' : '',
            ].join(' ')}
          >
            <span
              className="shrink-0 opacity-70 inline-flex items-center justify-center"
              style={{ width: 18, height: 18 }}
            >
              {effectiveCollapsed ? (
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m9 18 6-6-6-6" />
                </svg>
              ) : (
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m15 18-6-6 6-6" />
                </svg>
              )}
            </span>
            {!effectiveCollapsed && (
              <span className="text-[13px]">Yig'ish</span>
            )}
          </button>
          <Link
            href="/settings"
            className={[
              'w-full flex items-center gap-2.5 px-3 py-1.5 rounded-[8px]',
              pathname === '/settings'
                ? 'bg-cream text-ink'
                : 'text-ink-soft hover:text-ink hover:bg-cream transition-colors',
              effectiveCollapsed ? 'justify-center' : '',
            ].join(' ')}
            title={effectiveCollapsed ? 'Sozlamalar' : undefined}
          >
            <IconSettings className="shrink-0 opacity-70" />
            {!effectiveCollapsed && (
              <span className="text-[13px]">Sozlamalar</span>
            )}
          </Link>
          <button
            type="button"
            onClick={onSignOut}
            className={[
              'w-full flex items-center gap-2.5 px-3 py-1.5 rounded-[8px]',
              'text-ink-soft hover:text-ink hover:bg-cream transition-colors',
              effectiveCollapsed ? 'justify-center' : '',
            ].join(' ')}
            title={effectiveCollapsed ? 'Chiqish' : undefined}
          >
            <IconLogout className="shrink-0 opacity-70" />
            {!effectiveCollapsed && (
              <span className="text-[13px]">Chiqish</span>
            )}
          </button>
        </div>

        <style>{`
          @keyframes pulse-soft {
            0%, 100% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.5; transform: scale(1.3); }
          }
          .ilmmate-sidebar-scroll { scrollbar-width: thin; scrollbar-color: rgba(0,0,0,0.1) transparent; }
          .ilmmate-sidebar-scroll::-webkit-scrollbar { width: 4px; }
          .ilmmate-sidebar-scroll::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.08); border-radius: 2px; }
          .ilmmate-sidebar-scroll::-webkit-scrollbar-track { background: transparent; }
        `}</style>
      </aside>
    </>
  )
}

/**
 * Individual nav link with optional tooltip in collapsed mode.
 */
function NavLink({
  item,
  active,
  collapsed,
  onNavigate,
}: {
  item: NavItem
  active: boolean
  collapsed: boolean
  onNavigate: () => void
}) {
  const [hover, setHover] = useState(false)

  return (
    <li
      className="relative"
      onMouseEnter={() => collapsed && setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {/* Active left bar */}
      {active && !collapsed && (
        <span
          aria-hidden
          className="absolute left-0 top-1.5 bottom-1.5 w-[2px] bg-green-mid rounded-r-full"
        />
      )}
      <Link
        href={item.href}
        onClick={onNavigate}
        className={[
          'flex items-center gap-2.5 rounded-[8px] no-underline transition-colors',
          collapsed ? 'justify-center py-2 px-2 mx-0' : 'px-3 py-1.5',
          active
            ? collapsed
              ? 'bg-green-mid/10 text-ink'
              : 'text-ink bg-green-mid/[0.08]'
            : 'text-ink-soft hover:text-ink hover:bg-cream',
        ].join(' ')}
        aria-label={collapsed ? item.label : undefined}
      >
        <item.Icon
          className={[
            'shrink-0 transition-colors',
            active ? 'text-green-mid' : 'opacity-70',
          ].join(' ')}
        />
        {!collapsed && (
          <>
            <span className="text-[13px] flex-1 truncate">{item.label}</span>
            {item.badge && item.badge > 0 ? (
              <span className="font-mono text-[10px] tabular-nums bg-orange/15 text-orange px-1.5 py-0.5 rounded-full leading-none">
                {item.badge > 99 ? '99+' : item.badge}
              </span>
            ) : null}
          </>
        )}
      </Link>

      {/* Tooltip (collapsed + hover) */}
      {collapsed && hover && (
        <div
          role="tooltip"
          className="hidden lg:flex absolute left-full top-1/2 -translate-y-1/2 ml-2 z-[60] items-center gap-2 px-2.5 py-1.5 rounded-[6px] bg-ink text-cream shadow-lg whitespace-nowrap pointer-events-none"
        >
          <span className="text-[12px]">{item.label}</span>
          {item.badge && item.badge > 0 ? (
            <span className="font-mono text-[10px] tabular-nums bg-orange/30 text-orange px-1.5 py-0.5 rounded-full leading-none">
              {item.badge > 99 ? '99+' : item.badge}
            </span>
          ) : null}
        </div>
      )}
    </li>
  )
}
