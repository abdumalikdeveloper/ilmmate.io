'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { EmptyState } from '@/components/empty-state'
import { MarkdownText } from '@/components/markdown-text'

/**
 * Saved library — formulas, definitions, theorems.
 *
 * Two modes:
 *   1. Browse list (default)
 *   2. Add new entry (modal-like inline form)
 */

type Kind = 'formula' | 'definition' | 'theorem'
type Filter = 'all' | Kind

const KIND_LABEL: Record<Kind, string> = {
  formula: 'Formula',
  definition: "Ta'rif",
  theorem: 'Teorema',
}

const KIND_ICON: Record<Kind, string> = {
  formula: '∑',
  definition: '◉',
  theorem: '△',
}

export default function SavedPage() {
  const [filter, setFilter] = useState<Filter>('all')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)

  const countsQuery = trpc.saved.counts.useQuery()
  const listQuery = trpc.saved.list.useQuery({
    kind: filter === 'all' ? undefined : filter,
    search: search.trim() || undefined,
  })

  const utils = trpc.useUtils()
  const deleteMutation = trpc.saved.delete.useMutation({
    onSuccess: () => {
      utils.saved.list.invalidate()
      utils.saved.counts.invalidate()
      toast.success("O'chirildi")
    },
    onError: (err) => toast.error(err.message),
  })

  const counts = countsQuery.data ?? { all: 0, formula: 0, definition: 0, theorem: 0 }
  const items = listQuery.data ?? []

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          Saqlangan
        </p>
        <h1 className="mt-1 font-display text-[36px] leading-tight tracking-tight text-ink">
          Formula va <em className="italic text-green-mid">ta'riflar</em>
        </h1>
        <p className="mt-2 text-[14px] text-ink-muted">
          Muhim formulalar, ta'riflar va teoremalarni bir joyda saqlang.
        </p>
      </header>

      {/* Add button */}
      {!showForm ? (
        <div className="mb-6">
          <Button size="md" onClick={() => setShowForm(true)}>
            + Yangi qo'shish
          </Button>
        </div>
      ) : (
        <CreateForm
          onCancel={() => setShowForm(false)}
          onSuccess={() => {
            setShowForm(false)
            utils.saved.list.invalidate()
            utils.saved.counts.invalidate()
          }}
        />
      )}

      {/* Filter chips + search */}
      {counts.all > 0 ? (
        <section className="mb-5 space-y-3">
          <div className="flex flex-wrap gap-2">
            <FilterChip
              active={filter === 'all'}
              count={counts.all}
              onClick={() => setFilter('all')}
            >
              Hammasi
            </FilterChip>
            <FilterChip
              active={filter === 'formula'}
              count={counts.formula}
              onClick={() => setFilter('formula')}
            >
              Formula
            </FilterChip>
            <FilterChip
              active={filter === 'definition'}
              count={counts.definition}
              onClick={() => setFilter('definition')}
            >
              Ta'rif
            </FilterChip>
            <FilterChip
              active={filter === 'theorem'}
              count={counts.theorem}
              onClick={() => setFilter('theorem')}
            >
              Teorema
            </FilterChip>
          </div>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Qidirish…"
            className="w-full rounded-pill border border-border bg-cream px-4 py-2 text-[13px] text-ink focus:outline-none focus:border-ink-soft"
          />
        </section>
      ) : null}

      {/* List */}
      {listQuery.isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 rounded-[var(--radius-sm)] ilmmate-skeleton"
            />
          ))}
        </div>
      ) : counts.all === 0 ? (
        <EmptyState
          icon="∑"
          title="Hech narsa saqlanmagan"
          description="Material o'qiyotganda muhim formulalar va ta'riflarni shu yerda saqlang."
          action={{ label: "Birinchisini qo'shish", onClick: () => setShowForm(true) }}
        />
      ) : items.length === 0 ? (
        <EmptyState
          variant="plain"
          icon="∅"
          title="Topilmadi"
          description="Filtr yoki qidiruv shartlariga mos narsa yo'q."
        />
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <SavedItem
              key={item.id}
              item={item}
              onDelete={() => {
                if (!confirm("O'chirishni tasdiqlaysizmi?")) return
                deleteMutation.mutate({ id: item.id })
              }}
            />
          ))}
        </div>
      )}
    </main>
  )
}

// ─── Sub-components ────────────────────────────────────────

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

function SavedItem({
  item,
  onDelete,
}: {
  item: {
    id: string
    label: string
    content: string
    kind: string
    documentId: string | null
    tags: string[] | null
  }
  onDelete: () => void
}) {
  const kind = item.kind as Kind
  return (
    <article className="group rounded-[var(--radius-sm)] border border-border bg-surface-card p-5 transition-colors hover:border-ink-soft">
      <div className="flex items-start justify-between gap-4 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-full bg-yellow-soft text-orange font-display text-[14px]"
            title={KIND_LABEL[kind]}
          >
            {KIND_ICON[kind]}
          </span>
          <h3 className="font-display text-[16px] text-ink leading-tight truncate">
            {item.label}
          </h3>
        </div>
        <button
          type="button"
          onClick={onDelete}
          className="opacity-0 group-hover:opacity-100 transition-opacity text-ink-soft hover:text-danger text-[12px] font-mono uppercase tracking-[0.08em]"
        >
          o'chirish
        </button>
      </div>
      <div className="ml-9">
        <MarkdownText text={item.content} />
        {item.tags && item.tags.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {item.tags.map((t) => (
              <span
                key={t}
                className="font-mono text-[10px] uppercase tracking-[0.06em] bg-surface text-ink-soft px-2 py-0.5 rounded-pill"
              >
                #{t}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  )
}

function CreateForm({
  onCancel,
  onSuccess,
}: {
  onCancel: () => void
  onSuccess: () => void
}) {
  const [label, setLabel] = useState('')
  const [content, setContent] = useState('')
  const [kind, setKind] = useState<Kind>('formula')
  const [tagsInput, setTagsInput] = useState('')

  const mutation = trpc.saved.create.useMutation({
    onSuccess: () => {
      toast.success("Saqlandi")
      onSuccess()
    },
    onError: (err) => toast.error(err.message),
  })

  const handleSubmit = () => {
    if (label.trim().length < 1) {
      toast.error('Sarlavhani kiriting')
      return
    }
    if (content.trim().length < 1) {
      toast.error('Mazmunni kiriting')
      return
    }
    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0 && t.length <= 30)
      .slice(0, 8)
    mutation.mutate({
      label: label.trim(),
      content: content.trim(),
      kind,
      tags,
    })
  }

  return (
    <section className="mb-8 rounded-[var(--radius)] border border-border bg-surface-card p-6">
      <div className="mb-4 flex items-baseline justify-between">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          Yangi yozuv
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="text-ink-soft hover:text-ink text-[11px] font-mono uppercase tracking-[0.08em]"
        >
          yopish
        </button>
      </div>

      <label className="block mb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
        Turi
      </label>
      <div className="mb-4 flex flex-wrap gap-2">
        {(['formula', 'definition', 'theorem'] as Kind[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            className={[
              'rounded-pill px-3 py-1 text-[12px] font-medium transition-colors',
              kind === k
                ? 'bg-ink text-cream'
                : 'bg-cream text-ink-muted border border-border hover:border-ink-soft',
            ].join(' ')}
          >
            {KIND_ICON[k]} {KIND_LABEL[k]}
          </button>
        ))}
      </div>

      <label className="block mb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
        Sarlavha
      </label>
      <input
        type="text"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="Masalan: Pifagor teoremasi"
        className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[14px] text-ink focus:outline-none focus:border-ink-soft mb-4"
      />

      <label className="block mb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
        Mazmun (markdown qo'llab-quvvatlanadi)
      </label>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="a² + b² = c² (to'g'ri burchakli uchburchakda)"
        rows={4}
        className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[14px] text-ink focus:outline-none focus:border-ink-soft resize-y mb-4"
      />

      <label className="block mb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
        Teglar <span className="text-ink-soft">(ixtiyoriy, vergul bilan)</span>
      </label>
      <input
        type="text"
        value={tagsInput}
        onChange={(e) => setTagsInput(e.target.value)}
        placeholder="matematika, geometriya"
        className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[14px] text-ink focus:outline-none focus:border-ink-soft mb-5"
      />

      <div className="flex gap-2">
        <Button
          size="md"
          onClick={handleSubmit}
          disabled={mutation.isPending}
          loading={mutation.isPending}
        >
          Saqlash
        </Button>
        <Button variant="ghost" size="md" onClick={onCancel}>
          Bekor qilish
        </Button>
      </div>
    </section>
  )
}
