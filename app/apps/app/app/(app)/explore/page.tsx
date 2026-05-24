'use client'

import { useState } from 'react'
import Link from 'next/link'
import { trpc } from '@/lib/trpc'
import { EmptyState } from '@/components/empty-state'

/**
 * /explore — public material library.
 *
 * Browsing experience for community-shared materials. Anyone can read,
 * logged-in users can "Save to my javon" (creates an independent copy).
 */

type Subject =
  | 'matematika'
  | 'fizika'
  | 'kimyo'
  | 'biologiya'
  | 'tarix'
  | 'geografiya'
  | 'adabiyot'
  | 'ona-tili'
  | 'ingliz-tili'
  | 'rus-tili'
  | 'arab-tili'
  | 'informatika'
  | 'iqtisod'
  | 'huquq'
  | 'falsafa'
  | 'psixologiya'
  | 'tibbiyot'
  | 'muhandislik'
  | 'dtm'
  | 'ielts'
  | 'sat'
  | 'boshqa'

const SUBJECT_LABELS: Record<Subject, string> = {
  matematika: 'Matematika',
  fizika: 'Fizika',
  kimyo: 'Kimyo',
  biologiya: 'Biologiya',
  tarix: 'Tarix',
  geografiya: 'Geografiya',
  adabiyot: 'Adabiyot',
  'ona-tili': "Ona tili",
  'ingliz-tili': 'Ingliz tili',
  'rus-tili': 'Rus tili',
  'arab-tili': 'Arab tili',
  informatika: 'Informatika',
  iqtisod: 'Iqtisod',
  huquq: 'Huquq',
  falsafa: 'Falsafa',
  psixologiya: 'Psixologiya',
  tibbiyot: 'Tibbiyot',
  muhandislik: 'Muhandislik',
  dtm: 'DTM',
  ielts: 'IELTS',
  sat: 'SAT',
  boshqa: 'Boshqa',
}

const SUBJECT_KEYS = Object.keys(SUBJECT_LABELS) as Subject[]

type Sort = 'recent' | 'popular' | 'most-saved' | 'top-rated'

export default function ExplorePage() {
  const [subject, setSubject] = useState<Subject | undefined>(undefined)
  const [sort, setSort] = useState<Sort>('recent')
  const [search, setSearch] = useState('')

  const query = trpc.library.explore.useQuery({
    subject,
    sort,
    search: search.trim() || undefined,
    limit: 30,
  })

  const subjectStatsQuery = trpc.library.subjectStats.useQuery()

  const items = query.data ?? []
  const subjectStats = new Map(
    (subjectStatsQuery.data ?? []).map((s) => [s.subject, s.count]),
  )

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          Kutubxona
        </p>
        <h1 className="mt-1 font-display text-[36px] leading-tight tracking-tight text-ink">
          Ommaviy <em className="italic text-green-mid">materiallar</em>
        </h1>
        <p className="mt-2 text-[14px] text-ink-muted max-w-prose">
          Boshqa o'quvchilar ulashgan materiallarni o'rganing va o'z javoningizga
          qo'shing. Har material flashkartalar va xulosa bilan tayyor keladi.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[200px_1fr] gap-8">
        {/* Sidebar — subject filter */}
        <aside>
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
            Fan
          </p>
          <nav className="flex lg:flex-col gap-1.5 flex-wrap">
            <SubjectChip
              active={subject === undefined}
              count={subjectStatsQuery.data?.reduce(
                (sum, s) => sum + s.count,
                0,
              )}
              onClick={() => setSubject(undefined)}
            >
              Hammasi
            </SubjectChip>
            {SUBJECT_KEYS.map((s) => {
              const c = subjectStats.get(s) ?? 0
              if (c === 0 && subject !== s) return null
              return (
                <SubjectChip
                  key={s}
                  active={subject === s}
                  count={c}
                  onClick={() => setSubject(s)}
                >
                  {SUBJECT_LABELS[s]}
                </SubjectChip>
              )
            })}
          </nav>
        </aside>

        {/* Main */}
        <section>
          {/* Controls */}
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Qidirish (sarlavha yoki tavsif)…"
              className="flex-1 min-w-[200px] rounded-pill border border-border bg-cream px-4 py-2 text-[13px] text-ink focus:outline-none focus:border-ink-soft"
            />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="rounded-pill border border-border bg-cream px-3 py-2 text-[12px] text-ink cursor-pointer hover:border-ink-soft transition-colors"
            >
              <option value="recent">Eng yangi</option>
              <option value="popular">Eng ko'p ko'rilgan</option>
              <option value="most-saved">Eng ko'p saqlangan</option>
              <option value="top-rated">Eng yuqori baholangan</option>
            </select>
          </div>

          {/* List */}
          {query.isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-28 rounded-[var(--radius-sm)] ilmmate-skeleton"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon="∅"
              title="Hech narsa topilmadi"
              description={
                search.trim()
                  ? `'${search}' bo'yicha material yo'q.`
                  : "Bu fan bo'yicha hali material yo'q. Birinchi bo'lib siz ulashing!"
              }
              action={{ label: 'Material yuklash', href: '/materials' }}
            />
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <LibraryCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

function SubjectChip({
  active,
  count,
  onClick,
  children,
}: {
  active: boolean
  count?: number
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'flex items-center justify-between rounded-pill px-3 py-1.5 text-[12px] font-medium transition-colors text-left',
        active
          ? 'bg-ink text-cream'
          : 'bg-surface-card text-ink-muted border border-border hover:border-ink-soft hover:text-ink',
      ].join(' ')}
    >
      <span>{children}</span>
      {count !== undefined && count > 0 ? (
        <span
          className={[
            'ml-2 font-mono text-[10px] tabular-nums',
            active ? 'text-cream/70' : 'text-ink-soft',
          ].join(' ')}
        >
          {count}
        </span>
      ) : null}
    </button>
  )
}

function LibraryCard({
  item,
}: {
  item: {
    id: string
    title: string
    subject: string | null
    gradeLevel: string | null
    description: string | null
    sourceType: string
    saveCount: number
    viewCount: number
    publishedAt: Date | string | null
    authorUsername: string | null
    authorName: string | null
    avgStars?: number
    ratingCount?: number
  }
}) {
  return (
    <Link
      href={`/explore/${item.id}`}
      className="block rounded-[var(--radius-sm)] border border-border bg-surface-card p-5 no-underline transition-all hover:border-ink-soft hover:-translate-y-0.5"
    >
      {/* Top row — subject + grade */}
      <div className="flex flex-wrap items-center gap-2 mb-2">
        {item.subject ? (
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] bg-yellow-soft text-orange px-2 py-0.5 rounded-pill">
            {SUBJECT_LABELS[item.subject as Subject] ?? item.subject}
          </span>
        ) : null}
        {item.gradeLevel ? (
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] bg-surface text-ink-soft px-2 py-0.5 rounded-pill">
            {item.gradeLevel === 'oliy'
              ? 'Oliy'
              : item.gradeLevel === 'umumiy'
                ? 'Umumiy'
                : `${item.gradeLevel}-sinf`}
          </span>
        ) : null}
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft ml-auto">
          {item.sourceType.toUpperCase()}
        </span>
      </div>

      {/* Title */}
      <h3 className="font-display text-[18px] leading-tight text-ink mb-1.5">
        {item.title}
      </h3>

      {/* Rating row */}
      {item.ratingCount && item.ratingCount > 0 ? (
        <div className="flex items-center gap-2 mb-2 text-[12px] text-ink-soft">
          <span className="text-orange">★</span>
          <span className="font-mono tabular-nums text-ink">
            {(item.avgStars ?? 0).toFixed(1)}
          </span>
          <span className="font-mono text-[10px] tabular-nums">
            ({item.ratingCount})
          </span>
        </div>
      ) : null}

      {/* Description */}
      {item.description ? (
        <p className="text-[13px] text-ink-muted leading-relaxed mb-3 line-clamp-2">
          {item.description}
        </p>
      ) : null}

      {/* Footer — author + stats */}
      <div className="flex items-center justify-between gap-3 mt-3 pt-3 border-t border-border">
        <span className="text-[12px] text-ink-soft truncate">
          @{item.authorUsername ?? 'noma\'lum'}
        </span>
        <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft tabular-nums shrink-0">
          <span title="Saqlanish">↓ {item.saveCount}</span>
          <span title="Ko'rilish">◉ {item.viewCount}</span>
        </div>
      </div>
    </Link>
  )
}
