'use client'

import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Avatar, Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { RatingSection } from '@/components/rating-section'
import { QASection } from '@/components/qa-section'

/**
 * Public material detail.
 *
 * Anyone (logged in) can view metadata. "Save" button creates a copy
 * in their own javon, then redirects to it.
 *
 * Owners see "Sizning materialingiz" instead of save button.
 */
export default function ExploreDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const utils = trpc.useUtils()

  const docQuery = trpc.library.getPublicMeta.useQuery({
    documentId: params.id,
  })
  const meQuery = trpc.user.me.useQuery(undefined, { staleTime: Infinity })

  const saveMutation = trpc.library.save.useMutation({
    onSuccess: (res) => {
      toast.success(`Javoningizga qo'shildi (${res.cardsCount} ta karta)`)
      utils.document.list.invalidate()
      router.push(`/materials/${res.copyDocumentId}`)
    },
    onError: (err) => toast.error(err.message),
  })

  if (docQuery.isLoading) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <p className="font-mono text-[12px] uppercase tracking-widest text-ink-soft">
          Yuklanmoqda…
        </p>
      </main>
    )
  }

  if (!docQuery.data) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-16 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          404
        </p>
        <h1 className="mt-3 font-display text-[32px] leading-tight text-ink">
          Material <em className="italic text-ink-soft">topilmadi</em>
        </h1>
        <p className="mt-3 text-[14px] text-ink-muted">
          Bu material ommaviy emas yoki o'chirilgan.
        </p>
        <Link
          href="/explore"
          className="mt-8 inline-block font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft hover:text-ink no-underline"
        >
          ← Kutubxonaga
        </Link>
      </main>
    )
  }

  const doc = docQuery.data
  const isOwner = meQuery.data?.id === doc.authorId

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link
        href="/explore"
        className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft hover:text-ink no-underline"
      >
        ← Kutubxonaga
      </Link>

      <header className="mt-6 mb-8">
        {/* Tags */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          {doc.subject ? (
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] bg-yellow-soft text-orange px-2 py-0.5 rounded-pill">
              {doc.subject}
            </span>
          ) : null}
          {doc.gradeLevel ? (
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] bg-surface text-ink-soft px-2 py-0.5 rounded-pill">
              {doc.gradeLevel === 'oliy'
                ? 'Oliy'
                : doc.gradeLevel === 'umumiy'
                  ? 'Umumiy'
                  : `${doc.gradeLevel}-sinf`}
            </span>
          ) : null}
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
            {doc.sourceType.toUpperCase()}
          </span>
        </div>

        <h1 className="font-display text-[36px] leading-tight tracking-tight text-ink">
          {doc.title}
        </h1>

        {doc.description ? (
          <p className="mt-4 text-[15px] leading-relaxed text-ink-muted">
            {doc.description}
          </p>
        ) : null}
      </header>

      {/* Author + stats */}
      <section className="mb-8 rounded-[var(--radius-sm)] border border-border bg-surface-card p-5">
        <Link
          href={`/u/${doc.authorUsername}`}
          className="flex items-center gap-3 no-underline"
        >
          <Avatar
            size="sm"
            name={doc.authorName ?? doc.authorUsername ?? '?'}
            src={doc.authorImage ?? undefined}
          />
          <div className="min-w-0 flex-1">
            <p className="font-display text-[15px] text-ink leading-tight">
              {doc.authorName ?? doc.authorUsername}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
              @{doc.authorUsername}
            </p>
          </div>
        </Link>

        <div className="mt-4 grid grid-cols-3 gap-3 text-center border-t border-border pt-4">
          <div>
            <p className="font-display text-[24px] tabular-nums text-ink">
              {doc.flashcardCount}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
              Karta
            </p>
          </div>
          <div>
            <p className="font-display text-[24px] tabular-nums text-ink">
              {doc.saveCount}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
              Saqlangan
            </p>
          </div>
          <div>
            <p className="font-display text-[24px] tabular-nums text-ink">
              {doc.viewCount}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
              Ko'rilgan
            </p>
          </div>
        </div>
      </section>

      {/* What's included */}
      <section className="mb-8">
        <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          Materialda nima bor
        </p>
        <ul className="space-y-2">
          <li className="flex items-center gap-2 text-[14px] text-ink">
            <span className="text-green-mid">✓</span>
            {doc.flashcardCount} ta flashkarta
          </li>
          {doc.hasSummary ? (
            <li className="flex items-center gap-2 text-[14px] text-ink">
              <span className="text-green-mid">✓</span>
              Aqlli konspekt
            </li>
          ) : null}
          <li className="flex items-center gap-2 text-[14px] text-ink-soft">
            <span className="text-ink-soft">·</span>
            Test va aqliy xarita o'zingiz yaratasiz
          </li>
        </ul>
      </section>

      {/* CTA */}
      <section className="rounded-[var(--radius)] border border-orange bg-yellow-soft/30 p-6 text-center">
        {isOwner ? (
          <>
            <p className="font-display text-[18px] text-ink mb-3">
              Bu sizning materialingiz
            </p>
            <Link href={`/materials/${doc.id}`}>
              <Button size="md">Ochish →</Button>
            </Link>
          </>
        ) : (
          <>
            <p className="font-display text-[18px] text-ink mb-1">
              Bu materialni javoningizga qo'shing
            </p>
            <p className="text-[13px] text-ink-muted mb-4">
              Flashkartalar va xulosa nusxalanadi. SM-2 jadvalingiz o'zingizniki bo'ladi.
            </p>
            <Button
              size="md"
              onClick={() =>
                saveMutation.mutate({ documentId: doc.id })
              }
              disabled={saveMutation.isPending}
              loading={saveMutation.isPending}
            >
              {saveMutation.isPending
                ? 'Saqlanmoqda…'
                : "Javonga qo'shish →"}
            </Button>
          </>
        )}
      </section>

      {/* Ratings & reviews */}
      <div className="mt-10">
        <RatingSection documentId={doc.id} isOwner={isOwner} />
      </div>

      {/* Questions & Answers */}
      <QASection documentId={doc.id} />
    </main>
  )
}
