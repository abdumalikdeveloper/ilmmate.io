'use client'

import Link from 'next/link'
import { Button } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

/**
 * Today's review queue widget for the dashboard.
 *
 * States:
 *   - Loading: skeleton
 *   - No cards yet: prompt to upload material
 *   - No cards due: "all caught up" state
 *   - Cards due: show count + CTA to start
 */
export function TodayQueueWidget() {
  const statsQuery = trpc.review.getStats.useQuery(undefined, {
    staleTime: 30_000,
  })

  if (statsQuery.isLoading) {
    return (
      <section className="mb-10 rounded-[var(--radius)] border border-border bg-surface-card p-7">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          Bugungi maqsad
        </p>
        <div className="mt-4 h-6 w-48 rounded bg-surface" />
        <div className="mt-3 h-22 rounded bg-surface" />
      </section>
    )
  }

  const stats = statsQuery.data ?? { total: 0, due: 0, mastered: 0 }

  // ─── No cards at all ───
  if (stats.total === 0) {
    return (
      <section className="mb-10 rounded-[var(--radius)] border border-border bg-surface-card p-7">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          Bugungi maqsad
        </p>
        <h2 className="mt-2 font-display text-[28px] leading-tight tracking-tight text-ink">
          Birinchi material'dan boshlang
        </h2>
        <p className="mt-3 text-[14px] leading-relaxed text-ink-muted max-w-prose">
          Material yuklang — ilmmate undan flashkartalar va xulosa yaratadi,
          siz esa SR algoritmi yordamida o'rganasiz.
        </p>
        <Link href="/materials" className="inline-block mt-5">
          <Button size="md">Material yuklash →</Button>
        </Link>
      </section>
    )
  }

  // ─── All caught up ───
  if (stats.due === 0) {
    return (
      <section className="mb-10 rounded-[var(--radius)] border border-green-mid/30 bg-green-light/15 p-7">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div className="flex-1 min-w-[260px]">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-green-mid">
              Bugun tinch
            </p>
            <h2 className="mt-2 font-display text-[28px] leading-tight tracking-tight text-ink">
              Hozircha takrorlash kerak emas
            </h2>
            {stats.reviewedToday > 0 ? (
              <p className="mt-2 text-[13px] text-ink-soft">
                Bugun {stats.reviewedToday} ta karta ishladingiz · ajoyib
              </p>
            ) : (
              <p className="mt-2 text-[13px] text-ink-soft">
                Yangi material yuklang yoki dam oling
              </p>
            )}
          </div>

          <div className="flex flex-col items-end min-w-[140px]">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
              Mukammal
            </p>
            <p className="mt-1 font-display text-[28px] leading-none text-green-mid tabular-nums">
              {stats.mastered}
            </p>
            <p className="mt-1 font-mono text-[10px] text-ink-soft tabular-nums">
              {stats.total} dan
            </p>
          </div>
        </div>
      </section>
    )
  }

  // ─── Cards due — main case ───
  const masteredPct = stats.total > 0 ? Math.round((stats.mastered / stats.total) * 100) : 0

  return (
    <section className="mb-10 rounded-[var(--radius)] border border-border bg-surface-card p-7">
      <div className="flex items-start justify-between gap-6 flex-wrap">
        {/* Left: headline + CTA */}
        <div className="flex-1 min-w-[260px]">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-orange">
            Bugungi maqsad
          </p>
          <div className="mt-2 flex items-baseline gap-3">
            <p className="font-display text-[48px] leading-none text-ink tabular-nums">
              {stats.due}
            </p>
            <p className="text-[14px] text-ink-muted">
              ta karta kutmoqda
            </p>
          </div>
          {stats.reviewedToday > 0 ? (
            <p className="mt-2 text-[13px] text-ink-soft">
              Bugun {stats.reviewedToday} ta ishladingiz
            </p>
          ) : null}
          <Link href="/today" className="inline-block mt-5">
            <Button size="md">Takrorlashni boshlash →</Button>
          </Link>
        </div>

        {/* Right: mastery progress */}
        <div className="flex flex-col items-end min-w-[140px]">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
            O'zlashtirish
          </p>
          <p className="mt-1 font-display text-[28px] leading-none text-green-mid tabular-nums">
            {masteredPct}%
          </p>
          <div className="mt-2 h-1 w-32 overflow-hidden rounded-pill bg-surface">
            <div
              className="h-full rounded-pill bg-green-mid transition-all duration-500"
              style={{ width: `${masteredPct}%` }}
            />
          </div>
          <p className="mt-1.5 font-mono text-[10px] text-ink-soft tabular-nums">
            {stats.mastered} / {stats.total}
          </p>
        </div>
      </div>
    </section>
  )
}
