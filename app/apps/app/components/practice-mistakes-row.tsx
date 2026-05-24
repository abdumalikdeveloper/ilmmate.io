'use client'

import Link from 'next/link'
import { trpc } from '@/lib/trpc'

/**
 * Dashboard tools row — compact tiles for quick access to:
 *   - Quick Practice (Tezkor mashq)
 *   - Mistake Notebook (Xatolar daftari)
 *   - Saved Library (Saqlangan)
 *
 * Each tile shows a count badge when relevant. Hidden if user has no
 * cards at all (clean-slate state).
 */
export function PracticeAndMistakesRow() {
  const mistakeCountsQuery = trpc.mistake.counts.useQuery(undefined, {
    staleTime: 30_000,
  })
  const savedCountsQuery = trpc.saved.counts.useQuery(undefined, {
    staleTime: 30_000,
  })
  const reviewStatsQuery = trpc.review.getStats.useQuery(undefined, {
    staleTime: 60_000,
  })

  const unresolved = mistakeCountsQuery.data?.unresolved ?? 0
  const savedCount = savedCountsQuery.data?.all ?? 0
  const totalCards = reviewStatsQuery.data?.total ?? 0

  // Hide entirely if no cards yet — keep dashboard clean for new users
  if (totalCards === 0) return null

  return (
    <section className="mb-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
      {/* Quick Practice */}
      <Link
        href="/practice"
        className="rounded-[var(--radius-sm)] border border-border bg-surface-card px-5 py-4 no-underline transition-all hover:border-ink-soft hover:-translate-y-0.5"
      >
        <div className="flex items-center gap-3">
          <div className="shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-green-light border border-green-mid">
            <span className="font-display italic text-[18px] text-green-dark leading-none">
              ✦
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[15px] text-ink leading-tight">
              Tezkor mashq
            </p>
            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
              5 daqiqa
            </p>
          </div>
        </div>
      </Link>

      {/* Mistakes — shows badge if any unresolved */}
      <Link
        href="/mistakes"
        className="rounded-[var(--radius-sm)] border border-border bg-surface-card px-5 py-4 no-underline transition-all hover:border-ink-soft hover:-translate-y-0.5"
      >
        <div className="flex items-center gap-3">
          <div
            className={[
              'shrink-0 flex items-center justify-center w-10 h-10 rounded-full border relative',
              unresolved > 0
                ? 'bg-yellow-soft border-orange'
                : 'bg-surface border-border',
            ].join(' ')}
          >
            <span
              className={[
                'font-display italic text-[18px] leading-none',
                unresolved > 0 ? 'text-orange' : 'text-ink-soft',
              ].join(' ')}
            >
              !
            </span>
            {unresolved > 0 ? (
              <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-orange text-cream font-mono text-[10px] font-medium tabular-nums">
                {unresolved > 99 ? '99+' : unresolved}
              </span>
            ) : null}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[15px] text-ink leading-tight">
              Xatolar
            </p>
            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
              {unresolved > 0
                ? `${unresolved} ta hal qilinmagan`
                : 'Hammasi tartibda'}
            </p>
          </div>
        </div>
      </Link>

      {/* Saved Library */}
      <Link
        href="/saved"
        className="rounded-[var(--radius-sm)] border border-border bg-surface-card px-5 py-4 no-underline transition-all hover:border-ink-soft hover:-translate-y-0.5"
      >
        <div className="flex items-center gap-3">
          <div className="shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-yellow-soft border border-yellow">
            <span className="font-display text-[16px] text-orange leading-none">
              ∑
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[15px] text-ink leading-tight">
              Saqlangan
            </p>
            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
              {savedCount > 0
                ? `${savedCount} ta yozuv`
                : 'Formulalar, ta\'riflar'}
            </p>
          </div>
        </div>
      </Link>
    </section>
  )
}
