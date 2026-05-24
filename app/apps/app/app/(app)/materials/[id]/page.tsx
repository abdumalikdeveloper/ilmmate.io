'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Badge,
  BookIcon,
  Button,
  CardIcon,
  ConstellationIcon,
  PathIcon,
  toast,
} from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { NotesSection } from '@/components/notes-section'
import { ChatSection } from '@/components/chat-section'
import { MarkdownText } from '@/components/markdown-text'
import { AiHelperButtons } from '@/components/ai-helper-buttons'
import { PublishDialog } from '@/components/publish-dialog'

/**
 * Material detail — view, manage, and generate AI artifacts.
 *
 * Sections:
 *   - Header: title, type, size, status badge
 *   - Generate actions: flashcards + summary + quiz
 *   - Summary section (if generated)
 *   - Flashcards section (if generated)
 *   - Quiz history (if any quizzes exist)
 *   - File preview link (R2 download URL)
 *   - Delete (danger zone)
 */
export default function MaterialDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const utils = trpc.useUtils()
  const [publishDialogOpen, setPublishDialogOpen] = useState(false)

  const docQuery = trpc.document.get.useQuery({ id: params.id })
  const summaryQuery = trpc.document.getSummary.useQuery({ documentId: params.id })
  const flashcardsQuery = trpc.document.getFlashcards.useQuery({ documentId: params.id })
  const quizzesQuery = trpc.quiz.listForDocument.useQuery({ documentId: params.id })
  const mindMapsQuery = trpc.mindMap.listForDocument.useQuery({ documentId: params.id })

  const generateFlashcardsMutation = trpc.document.generateFlashcards.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.count} ta flashkarta yaratildi`)
      flashcardsQuery.refetch()
    },
    onError: (err) => toast.error(err.message),
  })

  const generateSummaryMutation = trpc.document.generateSummary.useMutation({
    onSuccess: () => {
      toast.success("Xulosa tayyor")
      summaryQuery.refetch()
    },
    onError: (err) => toast.error(err.message),
  })

  const generateQuizMutation = trpc.quiz.generate.useMutation({
    onSuccess: (data) => {
      toast.success("Test tayyor — yo'naltirilmoqda…")
      router.push(`/quiz/${data.quizId}`)
    },
    onError: (err) => toast.error(err.message),
  })

  const generateMindMapMutation = trpc.mindMap.generate.useMutation({
    onSuccess: (data) => {
      toast.success("Aqliy xarita tayyor — yo'naltirilmoqda…")
      router.push(`/mindmap/${data.mindMapId}`)
    },
    onError: (err) => toast.error(err.message),
  })

  const deleteMutation = trpc.document.delete.useMutation({
    onSuccess: () => {
      // Invalidate the list cache so /materials shows fresh data
      utils.document.list.invalidate()
      // Also clear any cached queries that might reference this doc
      utils.document.get.invalidate({ id: params.id })
      toast.success("Material o'chirildi")
      router.push('/materials')
      router.refresh()
    },
    onError: (err) => toast.error(err.message),
  })

  if (docQuery.isLoading) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-10">
        <p className="text-[14px] text-ink-soft">Yuklanmoqda…</p>
      </main>
    )
  }

  if (docQuery.isError || !docQuery.data) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-10">
        <p className="text-[14px] text-ink-muted">Material topilmadi.</p>
        <Link href="/materials" className="mt-4 inline-block">
          <Button variant="ghost" size="sm">← Javonga qaytish</Button>
        </Link>
      </main>
    )
  }

  const doc = docQuery.data
  const summaryData = summaryQuery.data
  const flashcards = flashcardsQuery.data ?? []

  const handleDelete = () => {
    if (!confirm("Bu materialni o'chirishni xohlaysizmi? Bu amalni qaytarib bo'lmaydi.")) {
      return
    }
    deleteMutation.mutate({ id: doc.id })
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <Link
        href="/materials"
        className="inline-block mb-6 text-[13px] text-ink-soft hover:text-ink hover:underline no-underline"
      >
        ← Javonga qaytish
      </Link>

      {/* Header */}
      <header className="mb-8 flex items-start gap-5">
        <span
          aria-hidden
          className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-yellow/30 text-orange"
        >
          <BookIcon size={26} />
        </span>
        <div className="flex-1 min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
            {doc.sourceType.toUpperCase()}
            {doc.sizeBytes ? ` · ${formatBytes(doc.sizeBytes)}` : ''}
          </p>
          <h1 className="mt-1 font-display text-[32px] leading-tight tracking-tight text-ink">
            {doc.title}
          </h1>
        </div>
        <div className="shrink-0">
          <StatusBadge status={doc.status} />
        </div>
      </header>

      {/* AI generation actions */}
      <section className="mb-10">
        <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          Yaratish
        </p>

        {doc.status !== 'ready' ? (
          <p className="text-[14px] text-ink-muted italic">
            {doc.status === 'processing' && "Matn ajratilmoqda. Bir oz kuting..."}
            {doc.status === 'failed' && "Matnni ajratib bo'lmadi. Material'ni o'chirib, qaytadan yuklang."}
            {doc.status === 'queued' && "Material navbatda kutmoqda..."}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <GenerateButton
              icon={<CardIcon size={22} />}
              title="Flashkartalar"
              description="12 ta savol-javob"
              accent="var(--color-aura-lang)"
              loading={generateFlashcardsMutation.isPending}
              hasResult={flashcards.length > 0}
              onClick={() =>
                generateFlashcardsMutation.mutate({ documentId: doc.id })
              }
            />
            <GenerateButton
              icon={<BookIcon size={22} />}
              title="Aqlli konspekt"
              description="Asosiy g'oyalar"
              accent="var(--color-aura-econ)"
              loading={generateSummaryMutation.isPending}
              hasResult={!!summaryData}
              onClick={() =>
                generateSummaryMutation.mutate({ documentId: doc.id })
              }
            />
            <GenerateButton
              icon={<PathIcon size={22} />}
              title="Test"
              description="10 ta savol"
              accent="var(--color-orange)"
              loading={generateQuizMutation.isPending}
              hasResult={(quizzesQuery.data?.length ?? 0) > 0}
              onClick={() => generateQuizMutation.mutate({ documentId: doc.id })}
            />
            <GenerateButton
              icon={<ConstellationIcon size={22} />}
              title="Aqliy xarita"
              description="Tushunchalar bog'lanishi"
              accent="var(--color-aura-stem)"
              loading={generateMindMapMutation.isPending}
              hasResult={(mindMapsQuery.data?.length ?? 0) > 0}
              onClick={() =>
                generateMindMapMutation.mutate({ documentId: doc.id })
              }
            />
          </div>
        )}
      </section>

      {/* Summary section */}
      {summaryData ? (
        <SummarySection
          summary={summaryData}
          documentId={params.id}
          documentTitle={doc.title}
        />
      ) : null}

      {/* Flashcards section */}
      {flashcards.length > 0 ? (
        <FlashcardsSection cards={flashcards} documentId={doc.id} />
      ) : null}

      {/* Quiz history */}
      {(quizzesQuery.data?.length ?? 0) > 0 ? (
        <QuizHistorySection quizzes={quizzesQuery.data ?? []} />
      ) : null}

      {/* Mind map history */}
      {(mindMapsQuery.data?.length ?? 0) > 0 ? (
        <MindMapHistorySection mindMaps={mindMapsQuery.data ?? []} />
      ) : null}

      {/* Notes — always shown so user can add even without other content */}
      {doc.status === 'ready' ? <NotesSection documentId={doc.id} /> : null}

      {/* AI chat — material-grounded companion */}
      {doc.status === 'ready' ? (
        <div className="mb-10">
          <ChatSection documentId={doc.id} />
        </div>
      ) : null}

      {/* File preview */}
      {doc.downloadUrl ? (
        <section className="mb-10">
          <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
            Faylni ko'rish
          </p>
          <a
            href={doc.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-border bg-surface-card px-4 py-2.5 text-[13px] text-ink hover:border-border-strong no-underline"
          >
            Yangi tabda ochish ↗
          </a>
        </section>
      ) : null}

      {/* Raw text preview (for pasted text) */}
      {doc.rawText && doc.sourceType === 'text' ? (
        <section className="mb-10">
          <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
            Matn ko'rinishi
          </p>
          <div className="rounded-[var(--radius)] border border-border bg-surface-card p-6 max-h-96 overflow-y-auto">
            <p className="text-[14px] leading-relaxed text-ink-muted whitespace-pre-wrap">
              {doc.rawText.slice(0, 5000)}
              {doc.rawText.length > 5000 ? '\n\n…' : ''}
            </p>
          </div>
        </section>
      ) : null}

      {/* Danger zone */}
      <section className="border-t border-border pt-6 flex flex-wrap gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setPublishDialogOpen(true)}
        >
          {doc.isPublic === 1 ? 'Kutubxonada · boshqarish' : 'Kutubxonaga ulashish'}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDelete}
          loading={deleteMutation.isPending}
        >
          Materialni o'chirish
        </Button>
      </section>

      {/* Publish dialog */}
      {publishDialogOpen ? (
        <PublishDialog
          documentId={doc.id}
          isPublic={doc.isPublic === 1}
          onClose={() => setPublishDialogOpen(false)}
          onPublished={() => {
            setPublishDialogOpen(false)
            utils.document.get.invalidate({ id: doc.id })
          }}
        />
      ) : null}
    </main>
  )
}

// ─── Sub-components ─────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  if (status === 'ready') return <Badge tone="accent" size="md">Tayyor</Badge>
  if (status === 'processing') return <Badge tone="muted" size="md">Ishlanmoqda</Badge>
  if (status === 'queued') return <Badge tone="muted" size="md">Navbatda</Badge>
  return <Badge tone="muted" size="md">Xato</Badge>
}

function GenerateButton({
  icon,
  title,
  description,
  accent,
  loading,
  hasResult,
  onClick,
}: {
  icon: React.ReactNode
  title: string
  description: string
  accent: string
  loading: boolean
  hasResult: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="group relative flex flex-col items-start gap-3 rounded-[var(--radius)] border border-border bg-surface-card p-5 text-left transition-all hover:border-border-strong hover:shadow-soft hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
    >
      <span
        aria-hidden
        className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)]"
        style={{
          backgroundColor: `color-mix(in srgb, ${accent} 14%, transparent)`,
          color: accent,
        }}
      >
        {icon}
      </span>
      <div>
        <p className="font-display text-[18px] leading-tight text-ink">
          {hasResult ? `${title} (qayta yaratish)` : title}
        </p>
        <p className="mt-1 text-[13px] text-ink-soft">{description}</p>
      </div>
      {loading ? (
        <span className="absolute right-3 top-3 font-mono text-[10px] uppercase tracking-[0.1em] text-orange">
          Yaratilmoqda…
        </span>
      ) : null}
    </button>
  )
}

function SummarySection({
  summary,
  documentId,
  documentTitle,
}: {
  summary: { title: string; keyPoints: string[]; tldr: string; createdAt: Date | string }
  documentId: string
  documentTitle: string
}) {
  return (
    <section className="mb-10">
      <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
        Aqlli konspekt
      </p>
      <div className="rounded-[var(--radius)] border border-border bg-surface-card p-7">
        <h2 className="font-display text-[24px] leading-tight tracking-tight text-ink mb-4">
          {summary.title}
        </h2>

        {/* TL;DR */}
        <div className="mb-5 rounded-[var(--radius-sm)] bg-yellow/20 px-4 py-3 border-l-2 border-orange">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-orange mb-1">
            Qisqacha
          </p>
          <MarkdownText text={summary.tldr} className="text-ink" />
        </div>

        {/* Key points */}
        <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          Asosiy g'oyalar
        </p>
        <ul className="flex flex-col gap-5">
          {summary.keyPoints.map((point, idx) => (
            <li key={idx} className="flex gap-3">
              <span className="shrink-0 font-mono text-[12px] text-ink-soft tabular-nums mt-0.5">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <div className="flex-1 min-w-0">
                <MarkdownText text={point} />
                <AiHelperButtons
                  text={point}
                  documentId={documentId}
                  context={documentTitle}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function FlashcardsSection({
  cards,
  documentId,
}: {
  cards: { id: string; front: string; back: string; difficulty: string }[]
  documentId: string
}) {
  return (
    <section className="mb-10">
      <div className="mb-4 flex items-baseline justify-between gap-3 flex-wrap">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          Flashkartalar
        </p>
        <div className="flex items-center gap-4">
          <p className="font-mono text-[11px] text-ink-soft tabular-nums">
            {cards.length} ta
          </p>
          <Link href={`/today?documentId=${documentId}`}>
            <Button size="sm">Mashq qilish →</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {cards.map((card) => (
          <FlashcardItem key={card.id} card={card} />
        ))}
      </div>
    </section>
  )
}

function FlashcardItem({
  card,
}: {
  card: { id: string; front: string; back: string; difficulty: string }
}) {
  const [flipped, setFlipped] = useState(false)

  const diffColor =
    card.difficulty === 'easy'
      ? 'var(--color-aura-econ)'
      : card.difficulty === 'hard'
        ? 'var(--color-orange)'
        : 'var(--color-aura-lang)'
  const diffLabel =
    card.difficulty === 'easy' ? 'Oson' : card.difficulty === 'hard' ? 'Qiyin' : "O'rtacha"

  return (
    <button
      type="button"
      onClick={() => setFlipped((f) => !f)}
      className="group flex flex-col items-start gap-3 rounded-[var(--radius)] border border-border bg-surface-card p-5 text-left transition-all hover:border-border-strong min-h-[140px]"
    >
      <div className="flex items-center justify-between w-full">
        <span
          className="font-mono text-[10px] uppercase tracking-[0.12em]"
          style={{ color: diffColor }}
        >
          {diffLabel}
        </span>
        <span className="font-mono text-[10px] text-ink-soft">
          {flipped ? 'Javob' : 'Savol'}
        </span>
      </div>

      <p className="text-[14px] leading-relaxed text-ink flex-1">
        {flipped ? card.back : card.front}
      </p>

      <span className="font-mono text-[10px] text-ink-soft">
        {flipped ? '← Savol' : 'Javob →'}
      </span>
    </button>
  )
}

function QuizHistorySection({
  quizzes,
}: {
  quizzes: Array<{ id: string; title: string; createdAt: Date | string }>
}) {
  return (
    <section className="mb-10">
      <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
        Testlar
      </p>
      <div className="space-y-2">
        {quizzes.map((q) => (
          <Link
            key={q.id}
            href={`/quiz/${q.id}`}
            className="flex items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-border bg-cream px-4 py-3 transition-all hover:border-ink-soft hover:-translate-y-0.5 no-underline"
          >
            <div className="flex-1 min-w-0">
              <p className="font-display text-[15px] text-ink truncate">
                {q.title}
              </p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
                {new Date(q.createdAt).toLocaleDateString('uz-UZ', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
            <span className="font-mono text-[11px] text-ink-soft">
              Boshlash →
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}

function MindMapHistorySection({
  mindMaps,
}: {
  mindMaps: Array<{ id: string; title: string; createdAt: Date | string }>
}) {
  return (
    <section className="mb-10">
      <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
        Aqliy xaritalar
      </p>
      <div className="space-y-2">
        {mindMaps.map((m) => (
          <Link
            key={m.id}
            href={`/mindmap/${m.id}`}
            className="flex items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-border bg-cream px-4 py-3 transition-all hover:border-ink-soft hover:-translate-y-0.5 no-underline"
          >
            <div className="flex-1 min-w-0">
              <p className="font-display text-[15px] text-ink truncate">
                {m.title}
              </p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
                {new Date(m.createdAt).toLocaleDateString('uz-UZ', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
            <span className="font-mono text-[11px] text-ink-soft">
              Ochish →
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
