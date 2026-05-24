'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { EmptyState } from '@/components/empty-state'

type Filter = 'unresolved' | 'all' | 'resolved'

/**
 * Mistake notebook — "Xatolar daftari".
 *
 * Shows wrong quiz answers + flashcards graded "Bilmadim" + manual entries.
 * Lets the user review and mark as resolved.
 */
export default function MistakesPage() {
  const [filter, setFilter] = useState<Filter>('unresolved')
  const listQuery = trpc.mistake.list.useQuery({ filter, limit: 100 })
  const countsQuery = trpc.mistake.counts.useQuery()
  const utils = trpc.useUtils()

  const resolveMutation = trpc.mistake.resolve.useMutation({
    onSuccess: () => {
      utils.mistake.list.invalidate()
      utils.mistake.counts.invalidate()
    },
  })
  const unresolveMutation = trpc.mistake.unresolve.useMutation({
    onSuccess: () => {
      utils.mistake.list.invalidate()
      utils.mistake.counts.invalidate()
    },
  })
  const deleteMutation = trpc.mistake.delete.useMutation({
    onSuccess: () => {
      utils.mistake.list.invalidate()
      utils.mistake.counts.invalidate()
      toast.success("O'chirildi")
    },
  })

  const mistakes = listQuery.data ?? []
  const counts = countsQuery.data ?? { total: 0, unresolved: 0 }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          Xatolar daftari
        </p>
        <h1 className="mt-1 font-display text-[36px] leading-tight tracking-tight text-ink">
          Mening <em className="italic text-orange">xatolarim</em>
        </h1>
        <p className="mt-2 text-[14px] text-ink-muted max-w-prose">
          Testdan xato javob bergan savollar bu yerga avtomatik saqlanadi.
          Ko'rib chiqing va "Tushundim" deb belgilang.
        </p>
      </header>

      {/* Filter chips + count */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <FilterChip
          active={filter === 'unresolved'}
          count={counts.unresolved}
          onClick={() => setFilter('unresolved')}
        >
          Tahlil qilish kerak
        </FilterChip>
        <FilterChip
          active={filter === 'resolved'}
          count={counts.total - counts.unresolved}
          onClick={() => setFilter('resolved')}
        >
          Tushunilgan
        </FilterChip>
        <FilterChip
          active={filter === 'all'}
          count={counts.total}
          onClick={() => setFilter('all')}
        >
          Hammasi
        </FilterChip>
      </div>

      {/* List */}
      {listQuery.isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 rounded-[var(--radius-sm)] ilmmate-skeleton"
            />
          ))}
        </div>
      ) : mistakes.length === 0 ? (
        filter === 'unresolved' && counts.total > 0 ? (
          <EmptyState
            icon="✓"
            title="Barchasi tushunilgan!"
            description="Tahlil qilish kerak bo'lgan xatolar yo'q. Ajoyib ish."
          />
        ) : (
          <EmptyState
            icon="?"
            title="Hali xato yo'q"
            description="Test topshirsangiz, noto'g'ri javoblar bu yerga saqlanadi."
            action={{ label: 'Materiallarga', href: '/materials' }}
          />
        )
      ) : (
        <div className="space-y-3">
          {mistakes.map((m) => (
            <article
              key={m.id}
              className={[
                'rounded-[var(--radius)] border p-5 transition-all',
                m.resolvedAt
                  ? 'border-border bg-surface-card opacity-70'
                  : 'border-orange/40 bg-yellow-soft/30',
              ].join(' ')}
            >
              {/* Source + date */}
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
                  {sourceLabel(m.source)} ·{' '}
                  {new Date(m.createdAt).toLocaleDateString('uz-UZ', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
                {m.resolvedAt ? (
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-green-dark">
                    ✓ Tushunilgan
                  </span>
                ) : null}
              </div>

              {/* Question */}
              <p className="font-display text-[16px] leading-snug text-ink mb-3">
                {m.question}
              </p>

              {/* User answer (wrong) */}
              {m.userAnswer ? (
                <div className="mb-2.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-danger mb-1">
                    Sizning javob
                  </p>
                  <p className="text-[13px] text-ink-muted line-through">
                    {m.userAnswer}
                  </p>
                </div>
              ) : null}

              {/* Correct answer */}
              <div className="mb-2.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-green-dark mb-1">
                  To'g'ri javob
                </p>
                <p className="text-[14px] text-ink font-medium">
                  {m.correctAnswer}
                </p>
              </div>

              {/* Explanation */}
              {m.explanation ? (
                <div className="mb-4 rounded-[var(--radius-sm)] bg-cream/50 px-3 py-2">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft mb-1">
                    Izoh
                  </p>
                  <p className="text-[13px] leading-relaxed text-ink-muted">
                    {m.explanation}
                  </p>
                </div>
              ) : null}

              {/* Actions */}
              <div className="flex gap-2 flex-wrap pt-2 border-t border-dashed border-border">
                {!m.resolvedAt ? (
                  <button
                    type="button"
                    onClick={() => resolveMutation.mutate({ id: m.id })}
                    disabled={resolveMutation.isPending}
                    className="rounded-pill bg-green-mid text-cream px-3 py-1 text-[11px] font-mono uppercase tracking-[0.08em] disabled:opacity-50 hover:bg-green-dark transition-colors"
                  >
                    ✓ Tushundim
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => unresolveMutation.mutate({ id: m.id })}
                    disabled={unresolveMutation.isPending}
                    className="rounded-pill bg-cream border border-border text-ink-muted px-3 py-1 text-[11px] font-mono uppercase tracking-[0.08em] disabled:opacity-50 hover:border-ink-soft"
                  >
                    Qaytarish
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (!confirm("Xato yozuvini o'chirish?")) return
                    deleteMutation.mutate({ id: m.id })
                  }}
                  disabled={deleteMutation.isPending}
                  className="rounded-pill text-ink-soft px-3 py-1 text-[11px] font-mono uppercase tracking-[0.08em] hover:text-danger transition-colors disabled:opacity-50"
                >
                  O'chirish
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="mt-12 text-center">
        <Link
          href="/dashboard"
          className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft hover:text-ink no-underline"
        >
          ← Bosh sahifaga
        </Link>
      </div>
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

function sourceLabel(source: string): string {
  if (source === 'quiz') return 'Testdan'
  if (source === 'flashcard') return 'Kartadan'
  if (source === 'manual') return "Qo'lda"
  return source
}
