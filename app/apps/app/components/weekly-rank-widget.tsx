'use client'

import Link from 'next/link'
import { trpc } from '@/lib/trpc'

/**
 * Compact "Bu hafta #N" widget for the dashboard.
 *
 * Shows the user's current weekly rank if they're in the top 50.
 * Below 50 or no Nur this week → returns null (silent).
 */
export function WeeklyRankWidget() {
  const query = trpc.social.getLeaderboard.useQuery(
    { period: 'weekly' },
    { staleTime: 60_000 },
  )

  if (query.isLoading || !query.data) return null
  const me = query.data.myEntry
  if (!me || me.nurAmount === 0) return null

  const isTopThree = me.rank <= 3
  const medal =
    me.rank === 1 ? '🥇' : me.rank === 2 ? '🥈' : me.rank === 3 ? '🥉' : null

  return (
    <Link
      href="/leaderboard"
      className="group block rounded-[var(--radius-sm)] border border-border bg-surface-card px-4 py-3 no-underline transition-all hover:-translate-y-0.5 hover:border-ink-soft"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {medal ? (
            <span className="text-[24px] leading-none shrink-0">{medal}</span>
          ) : (
            <span className="font-display text-[20px] text-ink tabular-nums shrink-0">
              #{me.rank}
            </span>
          )}
          <div className="min-w-0">
            <p className="font-display text-[15px] text-ink leading-tight">
              {isTopThree
                ? 'Siz top 3 dasiz!'
                : `Bu hafta ${me.rank}-o'rin`}
            </p>
            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
              {me.nurAmount.toLocaleString('uz-UZ')} Nur bu hafta
            </p>
          </div>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft group-hover:text-ink shrink-0">
          Reyting →
        </span>
      </div>
    </Link>
  )
}
