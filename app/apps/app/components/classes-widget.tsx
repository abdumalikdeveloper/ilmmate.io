'use client'

import Link from 'next/link'
import { trpc } from '@/lib/trpc'

/**
 * Compact dashboard widget showing the user's classes.
 *
 * Hidden if user has no classes (clean for solo learners).
 * Shows up to 3 most recent classes with code + name.
 */
export function ClassesWidget() {
  const query = trpc.class.listMine.useQuery(undefined, {
    staleTime: 60_000,
  })

  const classes = query.data ?? []
  if (query.isLoading || classes.length === 0) return null

  const visible = classes.slice(0, 3)
  const remaining = classes.length - visible.length

  return (
    <section className="mb-7 rounded-[var(--radius)] border border-border bg-surface-card p-5">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          Sinflarim ({classes.length})
        </p>
        <Link
          href="/classes"
          className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft hover:text-ink no-underline"
        >
          Hammasi →
        </Link>
      </div>

      <div className="space-y-1.5">
        {visible.map((c) => (
          <Link
            key={c.id}
            href={`/classes/${c.id}`}
            className="flex items-center gap-3 rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 no-underline transition-colors hover:border-ink-soft"
          >
            <div className="min-w-0 flex-1">
              <p className="font-display text-[14px] text-ink leading-tight truncate">
                {c.name}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
                {c.role === 'owner' ? "Egasi" : "A'zo"}
                {c.subject ? ` · ${c.subject}` : ''}
              </p>
            </div>
            <span className="shrink-0 font-mono text-[11px] text-ink-soft tabular-nums tracking-[0.15em]">
              {c.code}
            </span>
          </Link>
        ))}
        {remaining > 0 ? (
          <p className="px-3 pt-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
            yana {remaining} ta
          </p>
        ) : null}
      </div>
    </section>
  )
}
