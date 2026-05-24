'use client'

import Link from 'next/link'
import { trpc } from '@/lib/trpc'

/**
 * Compact dashboard widget showing the user's active roadmap.
 *
 * Shows:
 *   - Title + progress bar
 *   - "Today's day N — X tasks" preview
 *   - Quick link to full roadmap page
 *
 * Hidden if no active roadmap (user hasn't created one yet).
 */
export function RoadmapWidget() {
  const query = trpc.roadmap.getActive.useQuery(undefined, {
    staleTime: 60_000,
  })

  if (query.isLoading || !query.data) return null

  const data = query.data
  const completedSet = new Set(data.completedDays)
  const progress = Math.round(
    (data.completedDays.length / data.durationDays) * 100,
  )

  // Today's day data — clamp to last day if user is past end
  const todayDay = Math.min(data.todayDay, data.durationDays)
  const todayPlan = data.plan.days.find((d) => d.dayNumber === todayDay)
  const todayDone = completedSet.has(todayDay)

  return (
    <Link
      href="/roadmap"
      className="block mb-7 rounded-[var(--radius)] border border-border bg-surface-card p-5 no-underline transition-all hover:border-ink-soft"
    >
      {/* Header */}
      <div className="flex items-baseline justify-between mb-3 gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
            Yo'l xaritasi
          </p>
          <p className="mt-0.5 font-display text-[17px] text-ink leading-tight truncate">
            {data.title}
          </p>
        </div>
        <span className="font-display text-[20px] text-ink tabular-nums shrink-0">
          {progress}%
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 rounded-pill bg-surface overflow-hidden mb-3">
        <div
          className="h-full rounded-pill bg-green-mid transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Today's preview */}
      {todayPlan ? (
        <div className="flex items-center gap-3">
          <div
            className={[
              'shrink-0 flex items-center justify-center w-8 h-8 rounded-full font-mono text-[11px] tabular-nums',
              todayDone
                ? 'bg-green-mid text-cream'
                : 'bg-orange text-cream',
            ].join(' ')}
          >
            {todayDone ? '✓' : todayDay}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[14px] text-ink truncate">
              {todayPlan.title}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
              Bugun · {todayPlan.tasks.length} ta vazifa
            </p>
          </div>
          <span className="text-ink-soft shrink-0">→</span>
        </div>
      ) : (
        <p className="text-[13px] text-ink-muted">
          {data.completedDays.length} / {data.durationDays} kun bajarildi
        </p>
      )}
    </Link>
  )
}
