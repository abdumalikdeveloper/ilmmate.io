'use client'

import { trpc } from '@/lib/trpc'

/**
 * Compact bottom stats strip. Variant D style — minimal, not the main focus.
 *
 * Two cards side by side:
 *   1. Streak count + mini 7-day bar chart
 *   2. Mastered count / total + mastery percent
 */
export function StatsStrip() {
  const streakQuery = trpc.stats.getStreak.useQuery(undefined, {
    staleTime: 30_000,
  })
  const weeklyQuery = trpc.stats.getWeekly.useQuery(undefined, {
    staleTime: 30_000,
  })
  const reviewStatsQuery = trpc.review.getStats.useQuery(undefined, {
    staleTime: 30_000,
  })

  const streak = streakQuery.data
  const weekly = weeklyQuery.data ?? []
  const stats = reviewStatsQuery.data

  const maxValue = Math.max(1, ...weekly.map((d) => d.total))
  const masteryPct =
    stats && stats.total > 0
      ? Math.round((stats.mastered / stats.total) * 100)
      : 0

  // Don't render at all if there's nothing useful to show
  if (!streak || !stats || stats.total === 0) return null

  return (
    <section className="mb-10 grid grid-cols-1 gap-3 sm:grid-cols-2">
      {/* Streak + weekly */}
      <article className="rounded-[var(--radius-sm)] border border-border bg-surface-card p-5 flex items-center justify-between gap-4">
        <div>
          <p className="font-display text-[32px] leading-none text-ink tabular-nums">
            {streak.current}
            <span className="ml-1.5 text-[14px] text-ink-muted font-sans">
              {streak.current === 1 ? 'kun' : 'kun'}
            </span>
          </p>
          <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
            Ketma-ketlik
          </p>
        </div>
        <div className="flex items-end gap-1 h-10">
          {weekly.map((d) => {
            const heightPx = d.total === 0 ? 3 : Math.max(6, (d.total / maxValue) * 40)
            const isToday = d.day === todayStr()
            return (
              <div
                key={d.day}
                className={[
                  'w-1.5 rounded-sm transition-all',
                  d.total === 0
                    ? 'bg-surface'
                    : isToday
                      ? 'bg-orange'
                      : 'bg-green-mid/70',
                ].join(' ')}
                style={{ height: `${heightPx}px` }}
                title={`${d.total} ta amal`}
              />
            )
          })}
        </div>
      </article>

      {/* Mastery */}
      <article className="rounded-[var(--radius-sm)] border border-border bg-surface-card p-5 flex items-center justify-between gap-4">
        <div>
          <p className="font-display text-[32px] leading-none text-ink tabular-nums">
            {stats.mastered}
            <span className="text-ink-soft"> / {stats.total}</span>
          </p>
          <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
            O'zlashtirildi
          </p>
        </div>
        <p className="font-display italic text-[32px] leading-none text-green-mid tabular-nums">
          {masteryPct}%
        </p>
      </article>
    </section>
  )
}

function todayStr(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
