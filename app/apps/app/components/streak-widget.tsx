'use client'

import { trpc } from '@/lib/trpc'

/**
 * Streak + weekly activity widget.
 *
 * Three layers:
 *   1. Big "current streak" number with flame
 *   2. Mini bar chart of last 7 days
 *   3. Overview counters (total materials, cards, quizzes)
 */
export function StreakWidget() {
  const streakQuery = trpc.stats.getStreak.useQuery(undefined, {
    staleTime: 30_000,
  })
  const weeklyQuery = trpc.stats.getWeekly.useQuery(undefined, {
    staleTime: 30_000,
  })
  const overviewQuery = trpc.stats.getOverview.useQuery(undefined, {
    staleTime: 60_000,
  })

  const streak = streakQuery.data
  const weekly = weeklyQuery.data ?? []
  const overview = overviewQuery.data

  const maxValue = Math.max(1, ...weekly.map((d) => d.total))

  return (
    <section className="mb-10 grid gap-4 sm:grid-cols-3">
      {/* Streak card */}
      <article className="rounded-[var(--radius)] border border-border bg-surface-card p-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-orange">
          Ketma-ketlik
        </p>
        <div className="mt-3 flex items-baseline gap-2">
          <p className="font-display text-[56px] leading-none text-ink tabular-nums">
            {streak?.current ?? 0}
          </p>
          <p className="text-[14px] text-ink-muted">
            {streak?.current === 1 ? 'kun' : 'kun'}
          </p>
        </div>
        <p className="mt-3 text-[13px] text-ink-soft">
          {streak?.activeToday
            ? "Bugun faolsiz — davom eting"
            : streak && streak.current > 0
              ? "Bugun ham faollik ko'rsating"
              : "Birinchi qadam — bugun boshlang"}
        </p>
        {streak && streak.longest > streak.current ? (
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
            Rekord: {streak.longest} kun
          </p>
        ) : null}
      </article>

      {/* Weekly chart */}
      <article className="rounded-[var(--radius)] border border-border bg-surface-card p-6 sm:col-span-2">
        <div className="flex items-baseline justify-between gap-3 mb-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
            Oxirgi 7 kun
          </p>
          <p className="font-mono text-[10px] text-ink-soft tabular-nums">
            {weekly.reduce((sum, d) => sum + d.total, 0)} ta amal
          </p>
        </div>

      {/* Chart container — fixed height, bars relative to it */}
      <div className="flex h-24 items-end gap-2">
        {weekly.map((d) => {
          const heightPx = d.total === 0 ? 4 : Math.max(8, (d.total / maxValue) * 96)
          const isToday = d.day === lastDayString()
          const dayLabel = new Date(d.day).toLocaleDateString('uz-UZ', {
            weekday: 'short',
          })
          return (
            <div
              key={d.day}
              className="flex flex-1 flex-col items-center justify-end gap-1.5"
              style={{ height: '100%' }}
            >
              <div
                className={[
                  'w-full rounded-t transition-all duration-300',
                  d.total === 0
                    ? 'bg-surface'
                    : isToday
                      ? 'bg-orange'
                      : 'bg-green-mid/70',
                ].join(' ')}
                style={{ height: `${heightPx}px` }}
                title={`${dayLabel}: ${d.total} ta amal`}
              />
              <span
                className={[
                  'font-mono text-[10px] uppercase tracking-wider shrink-0',
                  isToday ? 'text-orange font-semibold' : 'text-ink-soft',
                ].join(' ')}
              >
                {dayLabel}
              </span>
            </div>
          )
        })}
      </div>

        {/* Mini overview */}
        {overview ? (
          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4">
            <OverviewCell label="Materiallar" value={overview.materials} />
            <OverviewCell label="Flashkartalar" value={overview.cards} />
            <OverviewCell label="Testlar" value={overview.quizzes} />
          </div>
        ) : null}
      </article>
    </section>
  )
}

function OverviewCell({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
        {label}
      </p>
      <p className="mt-0.5 font-display text-[20px] text-ink tabular-nums leading-none">
        {value}
      </p>
    </div>
  )
}

function lastDayString(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
