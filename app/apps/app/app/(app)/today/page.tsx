'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { showNurToast, showMilestoneToast } from '@/lib/nur-toast'
import { useBadgeQueue } from '@/lib/use-badge-queue'
import { LevelUpModal } from '@/components/level-up-modal'
import { BadgeUnlockedModal } from '@/components/badge-unlocked-modal'

/**
 * Today's review queue.
 *
 * Flow:
 *   1. Fetch up to 20 due cards on mount
 *   2. Show one at a time — front first
 *   3. User taps "Javobni ko'rsatish" → back appears
 *   4. User grades: Bilmadim / Qiyin / Yaxshi / Oson
 *   5. tRPC submitReview → backend updates SM-2 state
 *   6. Move to next card
 *   7. When queue empty → completion screen
 *
 * The card list is fetched once and held in memory. We don't refetch after
 * each review to avoid loading state between cards.
 */

type ReviewCard = {
  id: string
  front: string
  back: string
  difficulty: string
  ease: number
  interval: number
  repetitions: number
}

const GRADE_BUTTONS = [
  {
    grade: 0 as const,
    label: 'Bilmadim',
    hint: '1 daqiqada',
    color: 'var(--color-danger)',
  },
  {
    grade: 1 as const,
    label: 'Qiyin',
    hint: '1-3 kun',
    color: 'var(--color-orange)',
  },
  {
    grade: 2 as const,
    label: 'Yaxshi',
    hint: '4-6 kun',
    color: 'var(--color-green-mid)',
  },
  {
    grade: 3 as const,
    label: 'Oson',
    hint: '7+ kun',
    color: 'var(--color-aura-econ)',
  },
]

export default function TodayPage() {
  const searchParams = useSearchParams()
  const documentId = searchParams.get('documentId') ?? undefined

  const [showBack, setShowBack] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [completedCount, setCompletedCount] = useState(0)
  /** Cards that will resurface soon (within 10 min) — i.e. graded "Bilmadim". */
  const [returningCount, setReturningCount] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  /** Level-up modal state — set when grading triggers a level threshold. */
  const [levelUpData, setLevelUpData] = useState<{
    name: string
    tagline: string
    color: string
    glow: boolean
  } | null>(null)

  // Fetch due cards once; don't refetch between cards
  const dueQuery = trpc.review.getDueCards.useQuery(
    documentId ? { documentId } : {},
    { staleTime: Infinity },
  )
  const submitMutation = trpc.review.submitReview.useMutation()
  // Stats — refetched on completion screen so the "still pending" number is fresh
  const utils = trpc.useUtils()
  const statsQuery = trpc.review.getStats.useQuery(undefined, {
    enabled: false, // we'll call refetch() on completion
  })
  const badgeQueue = useBadgeQueue()

  // Cards held in state — we mutate this list as we progress
  const cards = useMemo<ReviewCard[]>(
    () => (dueQuery.data ?? []) as ReviewCard[],
    [dueQuery.data],
  )

  const currentCard = cards[currentIndex]
  const total = cards.length
  const isDone = total > 0 && currentIndex >= total

  const handleGrade = async (grade: 0 | 1 | 2 | 3) => {
    if (!currentCard || isSubmitting) return
    setIsSubmitting(true)
    try {
      const result = await submitMutation.mutateAsync({ cardId: currentCard.id, grade })
      setCompletedCount((c) => c + 1)
      // "Bilmadim" → karta 1 daqiqada qaytadi
      if (grade === 0) setReturningCount((c) => c + 1)

      // Nur feedback
      if (result.nur && result.nur.awarded > 0) {
        showNurToast(result.nur.awarded)
      }
      // Milestone toasts (streak 7, 30, 100)
      for (const m of result.nur?.milestones ?? []) {
        showMilestoneToast(m.awarded, m.levelName)
      }
      // Queue badge modals (one at a time)
      badgeQueue.enqueue(result.newBadges)
      // Level-up modal — show after all toasts queued
      const newLevel = result.nur?.newLevel
      if (result.nur?.leveledUp && newLevel) {
        // Push level-up after badges have time to be dismissed
        // (badge queue shows modals sequentially; user dismisses each)
        const badgeDelay = (result.newBadges?.length ?? 0) * 400
        setTimeout(() => {
          setLevelUpData(newLevel)
        }, 400 + badgeDelay)
      }
      // Invalidate Nur status + badges so avatar ring + profile refresh
      utils.nur.getStatus.invalidate()
      utils.social.getBadges.invalidate()

      setShowBack(false)
      const nextIndex = currentIndex + 1
      setCurrentIndex(nextIndex)
      // Reached end → refresh stats so completion screen shows accurate "pending"
      if (nextIndex >= total) {
        utils.review.getStats.invalidate()
        statsQuery.refetch()
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Saqlanmadi")
    } finally {
      setIsSubmitting(false)
    }
  }

  // ─── Loading ───
  if (dueQuery.isLoading) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-10">
        <p className="font-mono text-[12px] uppercase tracking-widest text-ink-soft">
          Yuklanmoqda…
        </p>
      </main>
    )
  }

  // ─── Empty queue ───
  if (total === 0) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-20 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-green-mid">
          Bugun tinch
        </p>
        <h1 className="mt-3 font-display text-[36px] leading-tight tracking-tight text-ink">
          Hozircha takrorlash uchun{' '}
          <em className="italic text-green-mid">hech narsa yo'q</em>
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-ink-muted max-w-md mx-auto">
          Yangi material yuklab, flashkartalar yarating. Yaratilgan kartalar shu yerda
          paydo bo'ladi.
        </p>
        <Link href="/materials" className="inline-block mt-8">
          <Button size="lg">Material yuklash →</Button>
        </Link>
      </main>
    )
  }

  // ─── Completion screen ───
  if (isDone) {
    const stillPending = statsQuery.data?.due ?? 0
    return (
      <main className="mx-auto max-w-2xl px-6 py-20 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-orange">
          Tabriklayman
        </p>
        <h1 className="mt-3 font-display text-[40px] leading-tight tracking-tight text-ink">
          Bugungi navbat{' '}
          <em className="italic text-green-mid">yakunlandi</em>
        </h1>

        {/* Main stat */}
        <div className="mt-8 inline-flex flex-col items-center rounded-[var(--radius)] border border-border bg-surface-card px-10 py-6">
          <p className="font-display text-[64px] leading-none text-green-mid tabular-nums">
            {completedCount}
          </p>
          <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
            ta karta ko'rib chiqdingiz
          </p>
        </div>

        {/* Explanation about returning cards */}
        {returningCount > 0 ? (
          <div className="mt-6 inline-block rounded-[var(--radius-sm)] border border-orange/30 bg-yellow/10 px-5 py-3 text-left max-w-md">
            <p className="text-[14px] leading-relaxed text-ink">
              <span className="font-semibold">{returningCount} ta karta</span>{' '}
              <span className="text-ink-muted">
                ("Bilmadim" deb belgilaganingiz) 1 daqiqadan keyin qaytib keladi —
                bu spaced repetition ishlashi.
              </span>
            </p>
          </div>
        ) : null}

        {/* Still pending */}
        {stillPending > 0 ? (
          <p className="mt-4 text-[14px] text-ink-muted">
            Hozircha kutilayotgan: <span className="font-semibold text-ink">{stillPending} ta</span>
          </p>
        ) : (
          <p className="mt-4 text-[14px] text-ink-muted">
            Yangi takrorlash uchun ma'lum vaqt o'tishi kerak.
          </p>
        )}

        <div className="mt-8 flex flex-col items-center gap-3">
          {stillPending > 0 ? (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex h-12 items-center justify-center rounded-pill bg-green-mid px-7 text-[14px] font-medium text-cream transition-transform hover:-translate-y-0.5"
            >
              Davom etish ({stillPending}) →
            </button>
          ) : (
            <Link href="/dashboard">
              <Button size="lg">Bosh sahifaga qaytish</Button>
            </Link>
          )}
          <Link href="/materials" className="text-[14px] text-ink-soft hover:text-ink hover:underline no-underline">
            Materiallarga o'tish
          </Link>
        </div>
      </main>
    )
  }

  // ─── Review screen ───
  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      {/* Progress */}
      <header className="mb-8 flex items-center justify-between gap-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          {currentIndex + 1} / {total}
        </p>
        <Link
          href="/dashboard"
          className="text-[13px] text-ink-soft hover:text-ink hover:underline no-underline"
        >
          Chiqish
        </Link>
      </header>

      {/* Progress bar */}
      <div className="mb-10 h-1 overflow-hidden rounded-pill bg-surface">
        <div
          className="h-full rounded-pill bg-green-mid transition-all duration-500"
          style={{ width: `${(currentIndex / total) * 100}%` }}
        />
      </div>

      {/* Card — premium 3D flip */}
      <div
        className="flashcard-scene mb-2"
        style={{ minHeight: 320 }}
      >
        <div
          className={[
            'flashcard-inner',
            showBack ? 'flashcard-inner--flipped' : '',
          ].join(' ')}
        >
          {/* Front face — question */}
          <article className="flashcard-face">
            <div className="flashcard-surface flashcard-surface--front">
              <span className="flashcard-tag">Savol</span>
              <p className="flashcard-text">{currentCard.front}</p>
              <button
                type="button"
                onClick={() => setShowBack(true)}
                className="flashcard-reveal-btn"
              >
                Javobni ko'rsatish
              </button>
            </div>
          </article>

          {/* Back face — answer + grading */}
          <article className="flashcard-face flashcard-face--back">
            <div className="flashcard-surface flashcard-surface--back">
              <span className="flashcard-tag flashcard-tag--answer">Javob</span>
              <p className="flashcard-text flashcard-text--answer">
                {currentCard.back}
              </p>
              <div className="mt-auto pt-5">
                <p className="mb-3 text-center text-[12px] text-ink-muted">
                  O'zingizni qanchalik bilganingizni baholang
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {GRADE_BUTTONS.map((btn) => (
                    <button
                      key={btn.grade}
                      type="button"
                      onClick={() => handleGrade(btn.grade)}
                      disabled={isSubmitting}
                      className="grade-btn"
                      style={
                        {
                          '--grade-color': btn.color,
                        } as Record<string, string>
                      }
                    >
                      <span
                        className="font-display text-[16px]"
                        style={{ color: btn.color }}
                      >
                        {btn.label}
                      </span>
                      <span className="font-mono text-[10px] text-ink-soft">
                        {btn.hint}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>

      {/* Tip */}
      <p className="mt-6 text-center text-[12px] text-ink-soft">
        SR algoritmi: tugmangizga qarab keyingi takrorlash vaqti hisoblanadi
      </p>

      {/* Badge unlocked modals — shown one at a time from the queue */}
      {badgeQueue.current ? (
        <BadgeUnlockedModal
          badge={badgeQueue.current}
          onClose={badgeQueue.dismiss}
        />
      ) : null}

      {/* Level-up celebration modal */}
      {levelUpData ? (
        <LevelUpModal
          levelName={levelUpData.name}
          tagline={levelUpData.tagline}
          color={levelUpData.color}
          glow={levelUpData.glow}
          onClose={() => setLevelUpData(null)}
        />
      ) : null}
    </main>
  )
}
