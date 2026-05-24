'use client'

import { useState } from 'react'
import Link from 'next/link'
import { trpc } from '@/lib/trpc'
import { LeaderboardRowSkeleton } from '@/components/skeletons'

/**
 * Leaderboard page — toggle between weekly / all-time rankings.
 *
 * Weekly resets every Monday (00:00 server time). All-time is lifetime Nur.
 * The user's own row is highlighted; if they're outside the top 50,
 * a separate "Sizning o'rningiz" row is shown at the bottom.
 */
export default function LeaderboardPage() {
  const [mode, setMode] = useState<'nur' | 'contributors'>('nur')
  const [period, setPeriod] = useState<'weekly' | 'all_time'>('weekly')
  const nurQuery = trpc.social.getLeaderboard.useQuery(
    { period },
    { enabled: mode === 'nur' },
  )
  const contributorsQuery = trpc.social.getTopContributors.useQuery(
    { limit: 30 },
    { enabled: mode === 'contributors' },
  )

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      {/* Header */}
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          Reyting jadvali
        </p>
        <h1 className="mt-2 font-display text-[38px] leading-tight tracking-tight text-ink">
          {mode === 'nur' ? "Top o'quvchilar" : 'Top hissadorlar'}
        </h1>
        <p className="mt-2 text-[13px] text-ink-muted max-w-md">
          {mode === 'nur'
            ? `Nur to'plash bo'yicha eng faol foydalanuvchilar.${
                period === 'weekly'
                  ? ' Har dushanba qaytadan boshlanadi.'
                  : " Ro'yxatdan o'tgandan beri jami."
              }`
            : 'Eng ko\'p foydali material ulashganlar — saqlanish, ko\'rilish va baholash bo\'yicha.'}
        </p>
      </header>

      {/* Mode tabs */}
      <div className="mb-4 inline-flex rounded-pill bg-surface-card border border-border p-1">
        <button
          onClick={() => setMode('nur')}
          className={[
            'px-4 py-1.5 rounded-pill text-[13px] font-medium transition-colors',
            mode === 'nur'
              ? 'bg-ink text-cream'
              : 'text-ink-muted hover:text-ink',
          ].join(' ')}
        >
          Nur reytingi
        </button>
        <button
          onClick={() => setMode('contributors')}
          className={[
            'px-4 py-1.5 rounded-pill text-[13px] font-medium transition-colors',
            mode === 'contributors'
              ? 'bg-ink text-cream'
              : 'text-ink-muted hover:text-ink',
          ].join(' ')}
        >
          Hissadorlar
        </button>
      </div>

      {/* Period toggle — only for Nur mode */}
      {mode === 'nur' ? (
        <div className="mb-6 inline-flex rounded-pill bg-surface-card border border-border p-1 ml-2">
          <button
            onClick={() => setPeriod('weekly')}
            className={[
              'px-4 py-1.5 rounded-pill text-[13px] font-medium transition-colors',
              period === 'weekly'
                ? 'bg-ink text-cream'
                : 'text-ink-muted hover:text-ink',
            ].join(' ')}
          >
            Haftalik
          </button>
          <button
            onClick={() => setPeriod('all_time')}
            className={[
              'px-4 py-1.5 rounded-pill text-[13px] font-medium transition-colors',
              period === 'all_time'
                ? 'bg-ink text-cream'
                : 'text-ink-muted hover:text-ink',
            ].join(' ')}
          >
            Doimiy
          </button>
        </div>
      ) : null}

      {/* Query routing */}
      {mode === 'contributors' ? (
        <ContributorsList query={contributorsQuery} />
      ) : (
        <NurList query={nurQuery} period={period} />
      )}
    </main>
  )
}

function NurList({
  query,
  period,
}: {
  query: ReturnType<typeof trpc.social.getLeaderboard.useQuery>
  period: 'weekly' | 'all_time'
}) {
  return (
    <>
      {query.isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <LeaderboardRowSkeleton key={i} />
          ))}
        </div>
      ) : query.data && query.data.entries.length > 0 ? (
        <>
          <div className="space-y-2">
            {query.data.entries.map((entry) => (
              <LeaderboardRow key={entry.userId} entry={entry} />
            ))}
          </div>

          {/* My position (if outside top 50) */}
          {query.data.myEntry &&
          !query.data.entries.find((e) => e.isMe) ? (
            <div className="mt-6 pt-6 border-t border-dashed border-border">
              <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
                Sizning o'rningiz
              </p>
              <LeaderboardRow entry={query.data.myEntry} />
            </div>
          ) : null}
        </>
      ) : (
        <div className="rounded-[var(--radius)] border border-dashed border-border bg-surface-card p-12 text-center">
          <p className="font-display text-[20px] text-ink">
            {period === 'weekly'
              ? "Bu hafta hali hech kim Nur to'plamadi"
              : "Hali hech kim Nur yo'q"}
          </p>
          <p className="mt-2 text-[13px] text-ink-muted">
            Birinchi o'rinni egallang — bugun bir nechta karta takrorlang.
          </p>
        </div>
      )}

      <div className="mt-10 text-center">
        <Link
          href="/dashboard"
          className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft hover:text-ink no-underline"
        >
          ← Bosh sahifaga qaytish
        </Link>
      </div>
    </>
  )
}

function ContributorsList({
  query,
}: {
  query: ReturnType<typeof trpc.social.getTopContributors.useQuery>
}) {
  if (query.isLoading) {
    return (
      <div className="space-y-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-16 rounded-[var(--radius-sm)] ilmmate-skeleton"
          />
        ))}
      </div>
    )
  }

  const items = query.data ?? []

  if (items.length === 0) {
    return (
      <div className="rounded-[var(--radius)] border border-dashed border-border bg-surface-card p-12 text-center">
        <p className="font-display text-[20px] text-ink">
          Hali hech kim material ulashmagan
        </p>
        <p className="mt-2 text-[13px] text-ink-muted">
          Birinchi bo'lib siz materialni kutubxonaga ulashing.
        </p>
        <Link
          href="/materials"
          className="mt-4 inline-block font-mono text-[11px] uppercase tracking-[0.12em] text-ink hover:text-ink-soft no-underline"
        >
          Materiallar →
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {items.map((row, i) => (
        <ContributorRow key={row.userId} rank={i + 1} row={row} />
      ))}
    </div>
  )
}

function ContributorRow({
  rank,
  row,
}: {
  rank: number
  row: {
    userId: string
    username: string | null
    name: string | null
    image: string | null
    materialCount: number
    totalSaves: number
    totalViews: number
    avgRating: number
    ratingCount: number
    score: number
  }
}) {
  const isPodium = rank <= 3
  const rankDisplay = isPodium ? medalFor(rank) : `#${rank}`

  return (
    <Link
      href={row.username ? `/u/${row.username}` : '#'}
      className="flex items-center gap-4 rounded-[var(--radius-sm)] px-4 py-3 border border-border bg-surface-card hover:border-ink-soft transition-colors no-underline"
    >
      <div
        className={[
          'shrink-0 w-12 text-center',
          isPodium
            ? 'text-[22px]'
            : 'font-mono text-[13px] text-ink-soft tabular-nums',
        ].join(' ')}
      >
        {rankDisplay}
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-display text-[15px] text-ink truncate">
          {row.name ?? row.username ?? "noma'lum"}
        </p>
        <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft tabular-nums">
          {row.materialCount} material · ↓ {row.totalSaves} · ◉ {row.totalViews}
          {row.ratingCount > 0
            ? ` · ★ ${row.avgRating.toFixed(1)}`
            : ''}
        </p>
      </div>

      <div className="text-right shrink-0">
        <p className="font-display text-[18px] text-ink tabular-nums leading-none">
          {row.score.toLocaleString('uz-UZ')}
        </p>
        <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
          Ball
        </p>
      </div>
    </Link>
  )
}

type Entry = {
  rank: number
  userId: string
  username: string
  nurAmount: number
  levelName: string
  levelColor: string
  isMe: boolean
}

function LeaderboardRow({ entry }: { entry: Entry }) {
  const isPodium = entry.rank <= 3
  const rankDisplay = entry.rank <= 3 ? medalFor(entry.rank) : `#${entry.rank}`

  return (
    <Link
      href={`/u/${entry.username}`}
      className={[
        'flex items-center gap-4 rounded-[var(--radius-sm)] px-4 py-3 border transition-all no-underline',
        entry.isMe
          ? 'bg-yellow-soft border-orange'
          : 'bg-surface-card border-border hover:border-ink-soft',
      ].join(' ')}
    >
      <div
        className={[
          'shrink-0 w-12 text-center',
          isPodium ? 'text-[22px]' : 'font-mono text-[13px] text-ink-soft tabular-nums',
        ].join(' ')}
      >
        {rankDisplay}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p
            className={[
              'font-display text-[15px] truncate',
              entry.isMe ? 'text-ink font-medium' : 'text-ink',
            ].join(' ')}
          >
            @{entry.username}
            {entry.isMe ? (
              <span className="ml-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-orange">
                · siz
              </span>
            ) : null}
          </p>
        </div>
        <p className="mt-0.5">
          <span
            className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.08em]"
            style={{ color: entry.levelColor }}
          >
            <span
              className="inline-block w-1.5 h-1.5 rounded-full"
              style={{ background: entry.levelColor }}
            />
            {entry.levelName}
          </span>
        </p>
      </div>

      <div className="text-right shrink-0">
        <p className="font-display text-[18px] text-ink tabular-nums leading-none">
          {entry.nurAmount.toLocaleString('uz-UZ')}
        </p>
        <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
          Nur
        </p>
      </div>
    </Link>
  )
}

function medalFor(rank: number): string {
  if (rank === 1) return '🥇'
  if (rank === 2) return '🥈'
  if (rank === 3) return '🥉'
  return `#${rank}`
}
