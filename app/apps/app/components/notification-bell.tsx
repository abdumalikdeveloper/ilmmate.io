'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { trpc } from '@/lib/trpc'
import { IconBell } from '@/components/icons'

/**
 * NotificationBell — bell icon with unread badge + dropdown list.
 *
 * Polls unread count; opens a dropdown of recent notifications. Clicking a
 * notification marks it read and navigates to its link. "Mark all read"
 * clears the badge.
 */
export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const utils = trpc.useUtils()

  const unreadQuery = trpc.notification.unreadCount.useQuery(undefined, {
    refetchInterval: 30_000,
  })
  const listQuery = trpc.notification.list.useQuery(
    { limit: 15 },
    { enabled: open },
  )
  const markRead = trpc.notification.markRead.useMutation()
  const markAllRead = trpc.notification.markAllRead.useMutation()

  // Close on outside click
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    if (open) document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open])

  const unread = unreadQuery.data ?? 0

  async function handleClick(n: {
    id: string
    link: string | null
    readAt: Date | null
  }) {
    if (!n.readAt) {
      await markRead.mutateAsync({ id: n.id }).catch(() => {})
      void utils.notification.unreadCount.invalidate()
    }
    setOpen(false)
    if (n.link) router.push(n.link)
  }

  async function handleMarkAll() {
    await markAllRead.mutateAsync().catch(() => {})
    void utils.notification.unreadCount.invalidate()
    void utils.notification.list.invalidate()
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Bildirishnomalar"
        className="relative p-1.5 text-ink-soft transition-colors hover:text-ink"
      >
        <IconBell className="h-5 w-5" />
        {unread > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange px-1 font-mono text-[10px] font-medium leading-none text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-border bg-cream shadow-lg">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="font-display text-[15px] text-ink">
              Bildirishnomalar
            </span>
            {unread > 0 ? (
              <button
                onClick={handleMarkAll}
                className="font-mono text-[10px] uppercase tracking-wide text-ink-soft hover:text-ink"
              >
                Hammasini o'qilgan
              </button>
            ) : null}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {listQuery.isLoading ? (
              <div className="space-y-2 p-3">
                <div className="ilmmate-skeleton h-12 rounded-lg" />
                <div className="ilmmate-skeleton h-12 rounded-lg" />
              </div>
            ) : (listQuery.data?.length ?? 0) === 0 ? (
              <p className="px-4 py-8 text-center text-[13px] text-ink-muted">
                Hozircha bildirishnoma yo'q
              </p>
            ) : (
              listQuery.data!.map((n) => (
                <button
                  key={n.id}
                  onClick={() => handleClick(n)}
                  className={[
                    'flex w-full items-start gap-3 border-b border-border/60 px-4 py-3 text-left transition-colors hover:bg-surface',
                    n.readAt ? 'opacity-60' : '',
                  ].join(' ')}
                >
                  {!n.readAt ? (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-orange" />
                  ) : (
                    <span className="mt-1.5 h-2 w-2 shrink-0" />
                  )}
                  <span className="flex-1 text-[13px] leading-snug text-ink">
                    {n.message}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
