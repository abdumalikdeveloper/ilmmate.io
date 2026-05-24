'use client'

import { useState } from 'react'
import { Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

type NoteItem = {
  id: string
  title: string
  contentMd: string
  updatedAt: Date | string
}

/**
 * Notes section attached to a material.
 *
 * UX:
 *   - Header with count + "Yangi izoh" toggle button
 *   - Empty state with prompt
 *   - List of existing notes (collapsed by default, click to expand)
 *   - Editor (only when adding or editing)
 */
export function NotesSection({ documentId }: { documentId: string }) {
  const [showEditor, setShowEditor] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftContent, setDraftContent] = useState('')

  const notesQuery = trpc.note.listForDocument.useQuery({ documentId })
  const utils = trpc.useUtils()

  const createMutation = trpc.note.create.useMutation({
    onSuccess: () => {
      toast.success("Izoh saqlandi")
      utils.note.listForDocument.invalidate({ documentId })
      resetEditor()
    },
    onError: (err) => toast.error(err.message),
  })
  const updateMutation = trpc.note.update.useMutation({
    onSuccess: () => {
      toast.success("Izoh yangilandi")
      utils.note.listForDocument.invalidate({ documentId })
      resetEditor()
    },
    onError: (err) => toast.error(err.message),
  })
  const deleteMutation = trpc.note.delete.useMutation({
    onSuccess: () => {
      toast.success("Izoh o'chirildi")
      utils.note.listForDocument.invalidate({ documentId })
    },
    onError: (err) => toast.error(err.message),
  })

  const notes = (notesQuery.data ?? []) as NoteItem[]

  function resetEditor() {
    setShowEditor(false)
    setEditingId(null)
    setDraftTitle('')
    setDraftContent('')
  }

  function startNew() {
    setShowEditor(true)
    setEditingId(null)
    setDraftTitle('')
    setDraftContent('')
  }

  function startEdit(n: NoteItem) {
    setShowEditor(true)
    setEditingId(n.id)
    setDraftTitle(n.title)
    setDraftContent(n.contentMd)
  }

  function handleSave() {
    if (!draftTitle.trim() || !draftContent.trim()) {
      toast.error("Sarlavha va matn to'ldirilmagan")
      return
    }
    if (editingId) {
      updateMutation.mutate({
        id: editingId,
        title: draftTitle,
        contentMd: draftContent,
      })
    } else {
      createMutation.mutate({
        documentId,
        title: draftTitle,
        contentMd: draftContent,
      })
    }
  }

  function handleDelete(id: string) {
    if (!window.confirm("Izohni o'chirishni tasdiqlaysizmi?")) return
    deleteMutation.mutate({ id })
  }

  const isSaving = createMutation.isPending || updateMutation.isPending

  return (
    <section className="mb-10">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          Izohlarim
          {notes.length > 0 ? (
            <span className="ml-2 tabular-nums">({notes.length})</span>
          ) : null}
        </p>
        {!showEditor ? (
          <button
            type="button"
            onClick={startNew}
            className="font-mono text-[11px] uppercase tracking-[0.1em] text-orange hover:text-ink no-underline"
          >
            + Yangi izoh
          </button>
        ) : null}
      </div>

      {/* Editor */}
      {showEditor ? (
        <article className="mb-3 rounded-[var(--radius-sm)] border border-orange/40 bg-yellow/5 p-4">
          <input
            type="text"
            placeholder="Sarlavha..."
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 font-display text-[16px] text-ink placeholder:text-ink-soft focus:outline-none focus:border-orange"
            maxLength={200}
          />
          <textarea
            placeholder="O'z fikrlaringizni yozing..."
            value={draftContent}
            onChange={(e) => setDraftContent(e.target.value)}
            rows={6}
            className="mt-3 w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[14px] leading-relaxed text-ink placeholder:text-ink-soft resize-y min-h-[140px] focus:outline-none focus:border-orange"
            maxLength={50_000}
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
              {draftContent.length} / 50 000
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetEditor}
                className="text-[13px] text-ink-soft hover:text-ink"
              >
                Bekor qilish
              </button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={isSaving || !draftTitle.trim() || !draftContent.trim()}
              >
                {isSaving ? 'Saqlanmoqda…' : editingId ? 'Yangilash' : 'Saqlash'}
              </Button>
            </div>
          </div>
        </article>
      ) : null}

      {/* Empty state */}
      {!showEditor && notes.length === 0 ? (
        <div className="rounded-[var(--radius-sm)] border border-dashed border-border bg-cream/50 p-8 text-center">
          <p className="text-[13px] text-ink-muted">
            Bu material haqida hali izohlar yo'q
          </p>
          <p className="mt-1 text-[12px] text-ink-soft">
            Yuqoridagi "Yangi izoh" tugmasini bosib boshlang
          </p>
        </div>
      ) : null}

      {/* Notes list */}
      {notes.length > 0 ? (
        <div className="space-y-3">
          {notes.map((n) => (
            <NoteCard
              key={n.id}
              note={n}
              onEdit={() => startEdit(n)}
              onDelete={() => handleDelete(n.id)}
              isEditing={editingId === n.id}
            />
          ))}
        </div>
      ) : null}
    </section>
  )
}

function NoteCard({
  note: n,
  onEdit,
  onDelete,
  isEditing,
}: {
  note: NoteItem
  onEdit: () => void
  onDelete: () => void
  isEditing: boolean
}) {
  const [expanded, setExpanded] = useState(false)

  return (
    <article
      className={[
        'rounded-[var(--radius-sm)] border bg-cream transition-all',
        isEditing ? 'border-orange/40 opacity-50' : 'border-border',
      ].join(' ')}
    >
      <header className="flex items-start justify-between gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="flex-1 text-left"
        >
          <p className="font-display text-[15px] text-ink truncate">
            {n.title}
          </p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
            {new Date(n.updatedAt).toLocaleDateString('uz-UZ', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </button>
        <div className="flex items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={onEdit}
            className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft hover:text-ink"
          >
            Tahrirlash
          </button>
          <span className="text-ink-soft">·</span>
          <button
            type="button"
            onClick={onDelete}
            className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft hover:text-danger"
          >
            O'chirish
          </button>
        </div>
      </header>

      {expanded ? (
        <div className="border-t border-border px-4 py-3">
          <p className="text-[14px] leading-relaxed text-ink whitespace-pre-wrap">
            {n.contentMd}
          </p>
        </div>
      ) : null}
    </article>
  )
}
