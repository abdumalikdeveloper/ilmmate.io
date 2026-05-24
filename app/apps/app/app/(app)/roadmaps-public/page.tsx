'use client'

import { useState } from 'react'
import Link from 'next/link'
import { trpc } from '@/lib/trpc'
import { EmptyState } from '@/components/empty-state'

/**
 * /roadmaps-public — browse public roadmaps shared by other users.
 *
 * Anyone can "fork" a roadmap to make it their own active plan.
 */
export default function PublicRoadmapsPage() {
  const [sort, setSort] = useState<'recent' | 'most-forked'>('recent')

  const query = trpc.roadmap.explore.useQuery({ sort, limit: 30 })

  const items = query.data ?? []

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          Ommaviy rejalar
        </p>
        <h1 className="mt-1 font-display text-[36px] leading-tight tracking-tight text-ink">
          O'rganish <em className="italic text-green-mid">rejalari</em>
        </h1>
        <p className="mt-2 text-[14px] text-ink-muted max-w-prose">
          Boshqa o'quvchilar tuzgan o'rganish rejalari. Birini tanlab, o'zingizga qabul qiling.
        </p>
      </header>

      {/* Sort */}
      <div className="mb-5">
        <select
          value={sort}
          onChange={(e) =>
            setSort(e.target.value as 'recent' | 'most-forked')
          }
          className="rounded-pill border border-border bg-cream px-3 py-2 text-[12px] text-ink cursor-pointer hover:border-ink-soft transition-colors"
        >
          <option value="recent">Eng yangi</option>
          <option value="most-forked">Eng ko'p qabul qilingan</option>
        </select>
      </div>

      {/* List */}
      {query.isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 rounded-[var(--radius-sm)] ilmmate-skeleton"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon="◎"
          title="Ommaviy reja yo'q"
          description="Hozircha hech kim rejasini ulashmagan. Birinchi bo'lib siz ulashing!"
          action={{ label: "Yo'l xaritalarim", href: '/roadmap' }}
        />
      ) : (
        <div className="space-y-3">
          {items.map((r) => (
            <RoadmapCard key={r.id} item={r} />
          ))}
        </div>
      )}
    </main>
  )
}

function RoadmapCard({
  item,
}: {
  item: {
    id: string
    title: string
    goal: string
    durationDays: number
    dailyMinutes: number
    level: string
    publicDescription: string | null
    forkCount: number
    authorUsername: string | null
    authorName: string | null
  }
}) {
  return (
    <Link
      href={`/roadmaps-public/${item.id}`}
      className="block rounded-[var(--radius-sm)] border border-border bg-surface-card p-5 no-underline transition-all hover:border-ink-soft hover:-translate-y-0.5"
    >
      {/* Top row — duration + level */}
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] bg-yellow-soft text-orange px-2 py-0.5 rounded-pill">
          {item.durationDays} kun
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] bg-surface text-ink-soft px-2 py-0.5 rounded-pill">
          {item.dailyMinutes} daq/kun
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] bg-surface text-ink-soft px-2 py-0.5 rounded-pill">
          {levelLabel(item.level)}
        </span>
      </div>

      {/* Title */}
      <h3 className="font-display text-[18px] leading-tight text-ink mb-1.5">
        {item.title}
      </h3>

      {/* Goal */}
      <p className="text-[13px] text-ink-muted leading-relaxed line-clamp-1 mb-2">
        🎯 {item.goal}
      </p>

      {/* Description */}
      {item.publicDescription ? (
        <p className="text-[13px] text-ink-muted leading-relaxed mb-3 line-clamp-2">
          {item.publicDescription}
        </p>
      ) : null}

      {/* Footer — author + stats */}
      <div className="flex items-center justify-between gap-3 mt-3 pt-3 border-t border-border">
        <span className="text-[12px] text-ink-soft truncate">
          @{item.authorUsername ?? "noma'lum"}
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft tabular-nums shrink-0">
          ⎘ {item.forkCount}
        </span>
      </div>
    </Link>
  )
}

function levelLabel(level: string): string {
  if (level === 'beginner') return 'Boshlovchi'
  if (level === 'intermediate') return "O'rta"
  if (level === 'advanced') return 'Yuqori'
  return level
}
