'use client'

import { useState, useMemo } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { showNurToast } from '@/lib/nur-toast'
import { useBadgeQueue } from '@/lib/use-badge-queue'
import { LevelUpModal } from '@/components/level-up-modal'
import { BadgeUnlockedModal } from '@/components/badge-unlocked-modal'

/**
 * Quiz taking interface.
 *
 * Flow:
 *   1. Fetch quiz + questions (without correct answers)
 *   2. Show one question at a time with 4 options
 *   3. User selects option → highlighted, can change before submit
 *   4. "Keyingi" advances; on last question button becomes "Yakunlash"
 *   5. Submit all answers → server grades → result screen
 *
 * No timer in v1 — adds anxiety, hurts learning. Can be opt-in later.
 */

type Question = {
  id: string
  prompt: string
  options: string[]
  difficulty: string
}

type SubmitResult = {
  attemptId: string | undefined
  score: { correct: number; total: number; percent: number }
  breakdown: Array<{
    questionId: string
    prompt: string
    options: string[]
    userAnswer: number | null
    correctIndex: number
    isCorrect: boolean
    explanation: string
  }>
  nur?: {
    awarded: number
    leveledUp: boolean
    newLevel: { name: string; tagline: string; color: string; glow: boolean } | null
  }
  newBadges?: Array<{
    id: string
    name: string
    description: string
    icon: string
    tier: 'bronze' | 'silver' | 'gold' | 'legendary'
  }>
}

export default function QuizPage() {
  const params = useParams<{ id: string }>()
  const quizId = params.id

  const [currentIndex, setCurrentIndex] = useState(0)
  /** answers indexed by question.id */
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [result, setResult] = useState<SubmitResult | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [levelUpData, setLevelUpData] = useState<{
    name: string
    tagline: string
    color: string
    glow: boolean
  } | null>(null)
  const utils = trpc.useUtils()
  const badgeQueue = useBadgeQueue()

  const quizQuery = trpc.quiz.get.useQuery(
    { quizId },
    { staleTime: Infinity, retry: false },
  )
  const submitMutation = trpc.quiz.submit.useMutation()

  const questions = useMemo<Question[]>(
    () => (quizQuery.data?.questions ?? []) as Question[],
    [quizQuery.data],
  )
  const total = questions.length
  const currentQuestion = questions[currentIndex]
  const isLastQuestion = currentIndex === total - 1
  const allAnswered = total > 0 && Object.keys(answers).length === total

  const handleSelect = (optionIndex: number) => {
    if (!currentQuestion) return
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIndex }))
  }

  const handleNext = () => {
    if (currentIndex < total - 1) setCurrentIndex((i) => i + 1)
  }

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex((i) => i - 1)
  }

  const handleSubmit = async () => {
    if (!allAnswered || isSubmitting) return
    setIsSubmitting(true)
    try {
      const res = await submitMutation.mutateAsync({ quizId, answers })
      setResult(res)

      // Nur feedback
      if (res.nur && res.nur.awarded > 0) {
        showNurToast(res.nur.awarded, 'Test yakunlandi')
      }
      // Queue badge modals
      badgeQueue.enqueue(res.newBadges)
      const newLevel = res.nur?.newLevel
      if (res.nur?.leveledUp && newLevel) {
        const badgeDelay = (res.newBadges?.length ?? 0) * 400
        setTimeout(() => setLevelUpData(newLevel), 600 + badgeDelay)
      }
      utils.nur.getStatus.invalidate()
      utils.social.getBadges.invalidate()

      // Scroll to top so user sees the result
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Saqlanmadi")
    } finally {
      setIsSubmitting(false)
    }
  }

  // ─── Loading ───
  if (quizQuery.isLoading) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-10">
        <p className="font-mono text-[12px] uppercase tracking-widest text-ink-soft">
          Yuklanmoqda…
        </p>
      </main>
    )
  }

  if (quizQuery.error || !quizQuery.data) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-20 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-danger">
          Xato
        </p>
        <h1 className="mt-3 font-display text-[28px] text-ink">
          Test topilmadi
        </h1>
        <Link href="/materials" className="inline-block mt-6">
          <Button>Javonga qaytish</Button>
        </Link>
      </main>
    )
  }

  // ─── Result screen ───
  if (result) {
    return (
      <>
        <QuizResult result={result} quizId={quizId} />
        {badgeQueue.current ? (
          <BadgeUnlockedModal
            badge={badgeQueue.current}
            onClose={badgeQueue.dismiss}
          />
        ) : null}
        {levelUpData ? (
          <LevelUpModal
            levelName={levelUpData.name}
            tagline={levelUpData.tagline}
            color={levelUpData.color}
            glow={levelUpData.glow}
            onClose={() => setLevelUpData(null)}
          />
        ) : null}
      </>
    )
  }

  if (!currentQuestion) {
    return null
  }

  // ─── Quiz screen ───
  const selectedOption = answers[currentQuestion.id]
  const answeredCount = Object.keys(answers).length

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      {/* Header */}
      <header className="mb-6 flex items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
            {quizQuery.data.quiz.title}
          </p>
          <p className="mt-1 font-mono text-[11px] text-ink-soft tabular-nums">
            Savol {currentIndex + 1} / {total} · {answeredCount} ta javoblandi
          </p>
        </div>
        <Link
          href="/materials"
          className="text-[13px] text-ink-soft hover:text-ink hover:underline no-underline"
        >
          Chiqish
        </Link>
      </header>

      {/* Progress bar */}
      <div className="mb-8 h-1 overflow-hidden rounded-pill bg-surface">
        <div
          className="h-full rounded-pill bg-green-mid transition-all duration-300"
          style={{ width: `${((currentIndex + 1) / total) * 100}%` }}
        />
      </div>

      {/* Question */}
      <article className="rounded-[var(--radius)] border border-border bg-surface-card p-8">
        <h1 className="font-display text-[22px] leading-[1.4] text-ink mb-6">
          {currentQuestion.prompt}
        </h1>

        <div className="space-y-2.5">
          {currentQuestion.options.map((option, idx) => {
            const isSelected = selectedOption === idx
            const letter = String.fromCharCode(65 + idx) // A, B, C, D
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelect(idx)}
                className={[
                  'w-full text-left flex items-start gap-3 rounded-[var(--radius-sm)] border bg-cream px-4 py-3.5 transition-all',
                  isSelected
                    ? 'border-green-mid bg-green-light/15 shadow-[0_4px_12px_rgba(74,124,53,0.15)]'
                    : 'border-border hover:border-ink-soft hover:-translate-y-0.5',
                ].join(' ')}
              >
                <span
                  className={[
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[12px] font-medium',
                    isSelected
                      ? 'bg-green-mid text-cream'
                      : 'bg-surface text-ink-soft',
                  ].join(' ')}
                >
                  {letter}
                </span>
                <span className="text-[15px] leading-relaxed text-ink pt-0.5">
                  {option}
                </span>
              </button>
            )
          })}
        </div>
      </article>

      {/* Nav */}
      <div className="mt-6 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className="text-[14px] text-ink-soft hover:text-ink disabled:opacity-30 disabled:cursor-not-allowed"
        >
          ← Oldingi
        </button>

        {isLastQuestion ? (
          <Button
            size="lg"
            onClick={handleSubmit}
            disabled={!allAnswered || isSubmitting}
          >
            {isSubmitting ? 'Tekshirilmoqda…' : 'Yakunlash →'}
          </Button>
        ) : (
          <Button
            size="lg"
            onClick={handleNext}
            disabled={selectedOption === undefined}
          >
            Keyingi →
          </Button>
        )}
      </div>

      {!allAnswered && isLastQuestion ? (
        <p className="mt-4 text-center text-[12px] text-ink-soft">
          Yakunlash uchun barcha savollarni javoblang
        </p>
      ) : null}
    </main>
  )
}

// ─── Result component ───

function QuizResult({
  result,
  quizId,
}: {
  result: SubmitResult
  quizId: string
}) {
  const { score, breakdown } = result
  const tone =
    score.percent >= 80 ? 'green' : score.percent >= 50 ? 'orange' : 'danger'
  const message =
    score.percent >= 80
      ? "Ajoyib natija!"
      : score.percent >= 50
        ? "Yaxshi, lekin yana o'rganish kerak."
        : "Materialni qaytadan o'qib chiqing."

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      {/* Score */}
      <section className="mb-8 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-orange">
          Test yakunlandi
        </p>
        <div className="mt-4 inline-flex flex-col items-center rounded-[var(--radius)] border border-border bg-surface-card px-12 py-7">
          <p
            className="font-display text-[72px] leading-none tabular-nums"
            style={{
              color:
                tone === 'green'
                  ? 'var(--color-green-mid)'
                  : tone === 'orange'
                    ? 'var(--color-orange)'
                    : 'var(--color-danger)',
            }}
          >
            {score.percent}%
          </p>
          <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
            {score.correct} / {score.total} to'g'ri
          </p>
        </div>
        <p className="mt-4 text-[15px] text-ink-muted">{message}</p>
      </section>

      {/* Breakdown */}
      <section className="mb-8">
        <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          Tahlil
        </p>
        <div className="space-y-3">
          {breakdown.map((q, idx) => (
            <BreakdownItem key={q.questionId} item={q} number={idx + 1} />
          ))}
        </div>
      </section>

      {/* Actions */}
      <div className="flex flex-col items-center gap-3">
        <Link href={`/quiz/${quizId}`}>
          <Button
            variant="outline"
            onClick={() => window.location.reload()}
          >
            Qaytadan urinish
          </Button>
        </Link>
        <Link href="/materials" className="text-[14px] text-ink-soft hover:text-ink hover:underline no-underline">
          Javonga qaytish
        </Link>
      </div>
    </main>
  )
}

function BreakdownItem({
  item,
  number,
}: {
  item: SubmitResult['breakdown'][number]
  number: number
}) {
  const [expanded, setExpanded] = useState(false)
  const wasSkipped = item.userAnswer === null

  return (
    <article
      className={[
        'rounded-[var(--radius-sm)] border bg-cream',
        item.isCorrect
          ? 'border-green-mid/30 bg-green-light/10'
          : wasSkipped
            ? 'border-border'
            : 'border-danger/30 bg-yellow/10',
      ].join(' ')}
    >
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        className="w-full flex items-start gap-3 px-4 py-3.5 text-left"
      >
        <span
          className={[
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-medium',
            item.isCorrect
              ? 'bg-green-mid text-cream'
              : 'bg-danger text-cream',
          ].join(' ')}
        >
          {item.isCorrect ? '✓' : '✗'}
        </span>
        <div className="flex-1 min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft mb-1">
            Savol {number}
          </p>
          <p className="text-[14px] leading-relaxed text-ink">{item.prompt}</p>
        </div>
        <span className="text-[12px] text-ink-soft mt-1">
          {expanded ? '−' : '+'}
        </span>
      </button>

      {expanded ? (
        <div className="border-t border-border px-4 py-3 space-y-3">
          {/* Options with markers */}
          <div className="space-y-1.5">
            {item.options.map((option, idx) => {
              const isCorrect = idx === item.correctIndex
              const isUser = idx === item.userAnswer
              const letter = String.fromCharCode(65 + idx)
              return (
                <div
                  key={idx}
                  className={[
                    'flex items-start gap-2 rounded px-2 py-1.5 text-[13px]',
                    isCorrect
                      ? 'bg-green-light/30 text-ink font-medium'
                      : isUser
                        ? 'bg-yellow/30 text-ink'
                        : 'text-ink-muted',
                  ].join(' ')}
                >
                  <span className="font-mono text-[10px] uppercase pt-0.5 w-4">
                    {letter}
                  </span>
                  <span className="flex-1">{option}</span>
                  {isCorrect ? (
                    <span className="font-mono text-[10px] uppercase tracking-wide text-green-mid">
                      to'g'ri
                    </span>
                  ) : null}
                  {isUser && !isCorrect ? (
                    <span className="font-mono text-[10px] uppercase tracking-wide text-danger">
                      sizning
                    </span>
                  ) : null}
                </div>
              )
            })}
          </div>

          {/* Explanation */}
          {item.explanation ? (
            <div className="rounded-[var(--radius-sm)] bg-cream px-3 py-2.5 border-l-2 border-orange">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-orange mb-1">
                Izoh
              </p>
              <p className="text-[13px] leading-relaxed text-ink">
                {item.explanation}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}
