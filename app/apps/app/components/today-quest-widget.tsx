'use client'

import Link from 'next/link'
import { trpc } from '@/lib/trpc'

/**
 * Today's Quest — the primary "what should I do right now" card.
 *
 * Logic:
 *   1. If user has cards due → "N karta sizni kutmoqda" → /today
 *   2. Else if no materials yet → "Birinchi materialingizni yuklang" → /materials
 *   3. Else → "Tezkor mashq orqali bilimingizni mustahkamlang" → /practice
 *
 * Also shows daily progress (cards reviewed today / daily goal).
 */

const DAILY_CARD_GOAL = 20

export function TodayQuestWidget() {
  const statsQuery = trpc.review.getStats.useQuery(undefined, {
    staleTime: 30_000,
  })
  const docsQuery = trpc.document.list.useQuery(undefined, {
    staleTime: 60_000,
  })

  if (statsQuery.isLoading || docsQuery.isLoading) {
    return (
      <div className="mb-6 h-32 rounded-[var(--radius)] ilmmate-skeleton" />
    )
  }

  const stats = statsQuery.data
  const docs = docsQuery.data ?? []

  const dueCount = stats?.due ?? 0
  const reviewedToday = stats?.reviewedToday ?? 0
  const total = stats?.total ?? 0
  const progress = Math.min(
    100,
    Math.round((reviewedToday / DAILY_CARD_GOAL) * 100),
  )

  // Decide primary CTA
  let ctaHref = '/today'
  let ctaLabel = 'Bugungi navbat'
  let title = ''
  let description = ''

  if (total === 0 || docs.length === 0) {
    ctaHref = '/materials'
    ctaLabel = 'Material yuklash'
    title = 'Birinchi materialingizni yuklang'
    description =
      "Hujjat, PDF yoki YouTube havola — biz uchun farqi yo'q. AI flashkartalar va testlarni o'zi tayyorlaydi."
  } else if (dueCount > 0) {
    title = `${dueCount} ta karta sizni kutmoqda`
    description =
      reviewedToday > 0
        ? `Bugun ${reviewedToday} ta karta ko'rdingiz. Davom etamizmi?`
        : "Spaced repetition jadvali bo'yicha takrorlash vaqti."
  } else {
    ctaHref = '/practice'
    ctaLabel = 'Tezkor mashq'
    title = 'Bugun rejada karta yo\'q'
    description =
      reviewedToday > 0
        ? `Bugun ${reviewedToday} ta karta tugatdingiz. Aralash mashq qilish mumkin.`
        : 'Mavjud kartalarni aralash tartibda sinab ko\'rasizmi?'
  }

  return (
    <section
      className="mb-6 rounded-[var(--radius)] border p-6"
      style={{
        background:
          'linear-gradient(135deg, rgba(204,237,170,0.3) 0%, rgba(255,239,145,0.3) 100%)',
        borderColor: 'var(--color-green-mid)',
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-soft mb-2">
            Bugungi vazifa
          </p>
          <h2 className="font-display text-[26px] leading-tight tracking-tight text-ink">
            {title}
          </h2>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-muted max-w-prose">
            {description}
          </p>
        </div>
        <Link
          href={ctaHref}
          className="shrink-0 inline-flex items-center gap-2 rounded-pill bg-ink text-cream px-5 py-2.5 text-[13px] font-medium no-underline hover:bg-ink-muted transition-colors"
        >
          {ctaLabel} →
        </Link>
      </div>

      {/* Daily progress bar */}
      {total > 0 ? (
        <div className="mt-5 pt-5 border-t border-border">
          <div className="flex items-baseline justify-between mb-1.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
              Bugungi maqsad
            </p>
            <p className="font-mono text-[11px] tabular-nums text-ink">
              {reviewedToday} / {DAILY_CARD_GOAL} karta
            </p>
          </div>
          <div
            className="h-2 rounded-pill overflow-hidden"
            style={{ background: 'rgba(255,255,255,0.5)' }}
          >
            <div
              className="h-full rounded-pill transition-all duration-500"
              style={{
                width: `${progress}%`,
                background: 'var(--color-green-mid)',
              }}
            />
          </div>
        </div>
      ) : null}
    </section>
  )
}
