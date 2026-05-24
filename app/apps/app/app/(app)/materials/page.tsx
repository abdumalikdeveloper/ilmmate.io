'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Badge, BookIcon, Button } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { UploadDropzone } from '@/components/upload-dropzone'
import { EmptyState } from '@/components/empty-state'
import { MaterialCardSkeleton } from '@/components/skeletons'

type Filter = 'all' | 'ready' | 'processing' | 'failed'
type Sort = 'recent' | 'oldest' | 'title'

/**
 * Materials list page — user's uploaded documents.
 *
 * Layout:
 *   - Header with page title + count
 *   - Upload dropzone (always visible at top)
 *   - List of existing materials below
 *   - Empty state if no materials yet
 */
export default function MaterialsPage() {
  const listQuery = trpc.document.list.useQuery()
  const documents = listQuery.data ?? []
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('recent')

  // Apply filter + sort client-side (small dataset, no need for server)
  const visibleDocs = useMemo(() => {
    let list = documents
    if (filter !== 'all') {
      list = list.filter((d) => d.status === filter)
    }
    list = [...list].sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title)
      const aTime = new Date(a.createdAt).getTime()
      const bTime = new Date(b.createdAt).getTime()
      return sort === 'recent' ? bTime - aTime : aTime - bTime
    })
    return list
  }, [documents, filter, sort])

  const statusCounts = useMemo(() => {
    const counts = { all: documents.length, ready: 0, processing: 0, failed: 0 }
    for (const d of documents) {
      if (d.status === 'ready') counts.ready++
      else if (d.status === 'failed') counts.failed++
      else counts.processing++
    }
    return counts
  }, [documents])

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      {/* Header */}
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          Sizning javoningiz
        </p>
        <h1 className="mt-1 font-display text-[36px] leading-tight tracking-tight text-ink">
          Materiallar
          {documents.length > 0 ? (
            <span className="ml-3 font-mono text-[14px] text-ink-soft tabular-nums align-middle">
              {documents.length}
            </span>
          ) : null}
        </h1>
        <p className="mt-2 text-[14px] text-ink-muted max-w-prose">
          Yuklagan materiallaringizdan ilmmate flashkartalar, xulosalar va testlar yaratadi.
        </p>
      </header>

      {/* Upload dropzone */}
      <section className="mb-10">
        <UploadDropzone />
      </section>

      {/* Filter + sort controls (only if any documents exist) */}
      {documents.length > 0 ? (
        <section className="mb-5 flex flex-wrap items-center justify-between gap-3">
          {/* Filter chips */}
          <div className="flex flex-wrap gap-2">
            <FilterChip
              active={filter === 'all'}
              count={statusCounts.all}
              onClick={() => setFilter('all')}
            >
              Hammasi
            </FilterChip>
            <FilterChip
              active={filter === 'ready'}
              count={statusCounts.ready}
              onClick={() => setFilter('ready')}
            >
              Tayyor
            </FilterChip>
            {statusCounts.processing > 0 ? (
              <FilterChip
                active={filter === 'processing'}
                count={statusCounts.processing}
                onClick={() => setFilter('processing')}
              >
                Ishlanmoqda
              </FilterChip>
            ) : null}
            {statusCounts.failed > 0 ? (
              <FilterChip
                active={filter === 'failed'}
                count={statusCounts.failed}
                onClick={() => setFilter('failed')}
              >
                Xato
              </FilterChip>
            ) : null}
          </div>

          {/* Sort dropdown */}
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
              Saralash:
            </span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="rounded-pill border border-border bg-cream px-3 py-1 text-[12px] text-ink cursor-pointer hover:border-ink-soft transition-colors"
            >
              <option value="recent">Eng yangi</option>
              <option value="oldest">Eng eski</option>
              <option value="title">Sarlavha (A-Z)</option>
            </select>
          </div>
        </section>
      ) : null}

      {/* Documents list */}
      <section>
        {listQuery.isLoading ? (
          <div className="space-y-2">
            <MaterialCardSkeleton />
            <MaterialCardSkeleton />
            <MaterialCardSkeleton />
          </div>
        ) : documents.length === 0 ? (
          <EmptyState
            icon="+"
            title="Materiallar yo'q"
            description="Yuqoridagi joydan birinchi materialingizni yuklang."
          />
        ) : visibleDocs.length === 0 ? (
          <EmptyState
            variant="plain"
            icon="∅"
            title="Hech narsa topilmadi"
            description={`'${filterLabel(filter)}' filtri bo'yicha hech qanday material yo'q.`}
            action={{ label: 'Filtrlarni tozalash', onClick: () => setFilter('all') }}
          />
        ) : (
          <div className="flex flex-col gap-2">
            {visibleDocs.map((doc) => (
              <Link
                key={doc.id}
                href={`/materials/${doc.id}`}
                className="group flex items-center gap-4 rounded-[var(--radius-sm)] border border-border bg-surface-card p-4 transition-all hover:border-border-strong hover:-translate-y-0.5 no-underline"
              >
                <span
                  aria-hidden
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-yellow/30 text-orange"
                >
                  <BookIcon size={20} />
                </span>

                <div className="flex-1 min-w-0">
                  <p className="font-display text-[16px] leading-tight text-ink truncate">
                    {doc.title}
                  </p>
                  <p className="mt-0.5 text-[12px] text-ink-soft">
                    {doc.sourceType.toUpperCase()}
                    {doc.sizeBytes ? ` · ${formatBytes(doc.sizeBytes)}` : ''}
                    {' · '}
                    {formatRelativeDate(doc.createdAt)}
                  </p>
                </div>

                {doc.status !== 'ready' ? (
                  <Badge tone="muted" size="sm">
                    {doc.status === 'queued' ? 'Navbatda' : doc.status === 'processing' ? 'Ishlanmoqda' : 'Xato'}
                  </Badge>
                ) : null}
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}

function FilterChip({
  active,
  count,
  onClick,
  children,
}: {
  active: boolean
  count: number
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-[12px] font-medium transition-colors',
        active
          ? 'bg-ink text-cream'
          : 'bg-surface-card text-ink-muted border border-border hover:border-ink-soft hover:text-ink',
      ].join(' ')}
    >
      {children}
      <span
        className={[
          'font-mono text-[10px] tabular-nums',
          active ? 'text-cream/70' : 'text-ink-soft',
        ].join(' ')}
      >
        {count}
      </span>
    </button>
  )
}

function filterLabel(f: Filter): string {
  return f === 'all'
    ? 'Hammasi'
    : f === 'ready'
      ? 'Tayyor'
      : f === 'processing'
        ? 'Ishlanmoqda'
        : 'Xato'
}

// ─── Helpers ───

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function formatRelativeDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const diffMs = Date.now() - d.getTime()
  const diffMin = Math.floor(diffMs / 60_000)

  if (diffMin < 1) return 'hozir'
  if (diffMin < 60) return `${diffMin} daqiqa oldin`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr} soat oldin`
  const diffDay = Math.floor(diffHr / 24)
  if (diffDay < 7) return `${diffDay} kun oldin`
  return d.toLocaleDateString('uz-UZ')
}
