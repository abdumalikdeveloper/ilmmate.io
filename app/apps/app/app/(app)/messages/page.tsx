'use client'

import Link from 'next/link'
import { Avatar } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { EmptyState } from '@/components/empty-state'

/**
 * /messages — inbox of all DM conversations.
 */
export default function MessagesPage() {
  const query = trpc.buddy.listConversations.useQuery(undefined, {
    refetchInterval: 30_000,
  })

  const items = query.data ?? []

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          Xabarlar
        </p>
        <h1 className="mt-1 font-display text-[36px] leading-tight tracking-tight text-ink">
          <em className="italic text-green-mid">Suhbatlar</em>
        </h1>
      </header>

      {query.isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-16 rounded-[var(--radius-sm)] ilmmate-skeleton"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon="✉"
          title="Suhbatlar yo'q"
          description="O'qish hamrohi izlang va xabar yuboring."
          action={{ label: "Hamroh izlash", href: '/buddies' }}
        />
      ) : (
        <div className="space-y-2">
          {items.map((c) => (
            <Link
              key={c.userId}
              href={`/messages/${c.username}`}
              className={[
                'flex items-center gap-3 rounded-[var(--radius-sm)] border p-3 no-underline transition-colors',
                c.unread > 0
                  ? 'border-orange bg-yellow-soft/30 hover:bg-yellow-soft/40'
                  : 'border-border bg-surface-card hover:border-ink-soft',
              ].join(' ')}
            >
              <Avatar
                size="sm"
                name={c.name ?? c.username ?? '?'}
                src={c.image ?? undefined}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2 mb-0.5">
                  <p className="font-display text-[14px] text-ink leading-tight truncate">
                    {c.name ?? c.username}
                  </p>
                  <p className="shrink-0 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
                    {formatTime(c.lastAt)}
                  </p>
                </div>
                <p
                  className={[
                    'text-[13px] leading-snug truncate',
                    c.unread > 0 ? 'text-ink' : 'text-ink-soft',
                  ].join(' ')}
                >
                  {c.lastIsMine ? 'Siz: ' : ''}
                  {c.lastMessage}
                </p>
              </div>
              {c.unread > 0 ? (
                <span className="shrink-0 inline-flex items-center justify-center min-w-[20px] h-[20px] px-1.5 rounded-full bg-orange text-cream font-mono text-[10px] font-medium tabular-nums">
                  {c.unread > 99 ? '99+' : c.unread}
                </span>
              ) : null}
            </Link>
          ))}
        </div>
      )}
    </main>
  )
}

function formatTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const today = new Date()
  if (d.toDateString() === today.toDateString()) {
    return d.toLocaleTimeString('uz-UZ', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }
  return d.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short' })
}
