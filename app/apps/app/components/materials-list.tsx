'use client'

import Link from 'next/link'
import { Button } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { ContinueCardSkeleton, MaterialCardSkeleton } from './skeletons'
import { EmptyState } from './empty-state'

/**
 * Notion-style materials list with status indicators.
 *
 * Each material shows what's been generated and what's missing:
 *   ● 12 due       — has cards waiting (orange, high attention)
 *   ✓ Xulosa       — summary generated (green)
 *   ○ Test yo'q    — not yet generated (gray, suggestion)
 *
 * "Davom etish" featured card uses the most recently active material —
 * usually the one with most due cards or most recent activity.
 */

type DocumentRow = {
  id: string
  title: string
  sourceType: 'pdf' | 'docx' | 'text' | 'audio' | 'video' | 'image'
  sizeBytes: number
  status: 'queued' | 'processing' | 'ready' | 'failed'
  createdAt: Date | string
}

export function MaterialsList() {
  const documentsQuery = trpc.document.list.useQuery()
  const statsQuery = trpc.review.getStats.useQuery(undefined, { staleTime: 30_000 })

  if (documentsQuery.isLoading) {
    return (
      <div className="mb-10">
        <ContinueCardSkeleton />
        <div className="space-y-2">
          <MaterialCardSkeleton />
          <MaterialCardSkeleton />
          <MaterialCardSkeleton />
        </div>
      </div>
    )
  }

  const docs = (documentsQuery.data ?? []) as DocumentRow[]
  const stats = statsQuery.data

  // ─── EMPTY STATE — Javon bo'sh ───
  if (docs.length === 0) {
    return (
      <section className="mb-10">
        <EmptyState
          icon="+"
          title="Javoningiz bo'sh"
          description="Birinchi materialingizni yuklang — ilmmate undan flashkartalar, xulosa, test va aqliy xarita yaratadi."
          action={{ label: 'Material yuklash', href: '/materials' }}
        />
      </section>
    )
  }

  // ─── ACTIVE STATE ───
  // Pick the "continue" candidate — most recent ready material
  const continueDoc = docs.find((d) => d.status === 'ready') ?? docs[0]
  const otherDocs = docs.filter((d) => d.id !== continueDoc?.id).slice(0, 4)
  const dueCount = stats?.due ?? 0

  return (
    <>
      {/* Continue card — featured most recent */}
      {continueDoc ? (
        <section className="mb-7 rounded-[var(--radius)] border border-orange bg-surface-card p-8 relative overflow-hidden">
          {/* Subtle gradient overlay */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(135deg, rgba(255,239,145,0.4) 0%, transparent 60%)',
            }}
          />
          <div className="relative">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-orange">
              Davom etish
            </p>
            <h2 className="mt-2 font-display text-[28px] leading-tight tracking-tight text-ink">
              {continueDoc.title}
              {dueCount > 0 ? (
                <>
                  {' — '}
                  <em className="italic text-green-mid">{dueCount} ta</em> karta kutmoqda
                </>
              ) : null}
            </h2>
            <p className="mt-2 text-[13px] text-ink-muted">
              {formatTimeAgo(continueDoc.createdAt)} yuklangan ·{' '}
              {sourceTypeLabel(continueDoc.sourceType)}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {dueCount > 0 ? (
                <Link
                  href={`/today?documentId=${continueDoc.id}`}
                  className="inline-flex items-center gap-2 rounded-pill bg-ink px-5 py-2.5 text-[13px] font-medium text-cream no-underline hover:bg-ink-muted transition-colors"
                >
                  Takrorlashni boshlash →
                </Link>
              ) : null}
              <Link
                href={`/materials/${continueDoc.id}`}
                className="inline-flex items-center gap-2 rounded-pill border border-border bg-transparent px-5 py-2.5 text-[13px] font-medium text-ink no-underline hover:border-ink-soft transition-colors"
              >
                Material'ni ochish
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {/* Other materials list */}
      {otherDocs.length > 0 ? (
        <section className="mb-10">
          <div className="mb-4 flex items-baseline justify-between">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
              Sizning javon
            </p>
            <Link
              href="/materials"
              className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-soft hover:text-ink no-underline"
            >
              Hammasini ko'rish →
            </Link>
          </div>
          <div className="space-y-2">
            {otherDocs.map((doc) => (
              <MaterialCard key={doc.id} doc={doc} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  )
}

function MaterialCard({ doc }: { doc: DocumentRow }) {
  return (
    <Link
      href={`/materials/${doc.id}`}
      className="flex items-center gap-4 rounded-[var(--radius-sm)] border border-border bg-surface-card px-5 py-4 no-underline transition-all hover:-translate-y-0.5 hover:border-ink-soft"
    >
      {/* Type icon */}
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-yellow-soft text-orange font-mono text-[10px] font-semibold uppercase">
        {sourceTypeShort(doc.sourceType)}
      </div>

      {/* Title + meta */}
      <div className="flex-1 min-w-0">
        <p className="font-display text-[15px] font-medium text-ink truncate">
          {doc.title}
        </p>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
          {statusLabel(doc.status)} · {formatTimeAgo(doc.createdAt)}
        </p>
      </div>

      <span className="text-ink-soft text-[18px] shrink-0">›</span>
    </Link>
  )
}

// ─── helpers ───

function sourceTypeShort(t: DocumentRow['sourceType']): string {
  switch (t) {
    case 'pdf':
      return 'PDF'
    case 'docx':
      return 'DOC'
    case 'text':
      return 'TXT'
    case 'audio':
      return 'AUD'
    case 'video':
      return 'VID'
    case 'image':
      return 'IMG'
    default:
      return '·'
  }
}

function sourceTypeLabel(t: DocumentRow['sourceType']): string {
  switch (t) {
    case 'pdf':
      return 'PDF hujjat'
    case 'docx':
      return 'Word hujjat'
    case 'text':
      return 'Matn'
    case 'audio':
      return 'Audio'
    case 'video':
      return 'Video'
    case 'image':
      return 'Rasm'
    default:
      return 'Material'
  }
}

function statusLabel(s: DocumentRow['status']): string {
  switch (s) {
    case 'ready':
      return 'Tayyor'
    case 'processing':
      return 'Ishlanmoqda'
    case 'queued':
      return 'Navbatda'
    case 'failed':
      return 'Xato'
  }
}

function formatTimeAgo(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const diffMs = Date.now() - d.getTime()
  const minutes = Math.floor(diffMs / 60_000)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (minutes < 1) return 'Hozir'
  if (minutes < 60) return `${minutes} daqiqa oldin`
  if (hours < 24) return `${hours} soat oldin`
  if (days < 7) return `${days} kun oldin`
  return d.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short' })
}
