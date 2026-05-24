'use client'

import { useState, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button, OptionCard, Stepper, toast, uz } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

/**
 * VARK questionnaire — one question per screen, 20 total.
 *
 * Flow:
 *   1. Fetch all 20 questions on mount (single tRPC query)
 *   2. Show one at a time; user multi-selects up to 4 options
 *   3. "Davom etish" advances; on question 20 it becomes "Yakunlash"
 *   4. Submit assembles the answer map and POSTs via tRPC
 *   5. Result lives in URL or local state; redirect to /onboarding/result
 *
 * State shape:
 *   answers: Record<questionId, optionIds[]>
 *   currentIndex: 0-based position in the question array
 *
 * Edge: user can navigate Back; selections are preserved.
 * Edge: at least one selection required to advance.
 */
export default function VarkPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  // Preserve `from=dashboard` through the flow so result page knows where to return.
  const fromDashboard = searchParams.get('from') === 'dashboard'
  const resultHref = fromDashboard ? '/onboarding/result?from=dashboard' : '/onboarding/result'
  const skipHref = fromDashboard ? '/dashboard' : '/onboarding/profile'

  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string[]>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const questionsQuery = trpc.vark.getQuestions.useQuery()
  const submitMutation = trpc.vark.submitAttempt.useMutation()

  const questions = questionsQuery.data ?? []
  const total = questions.length
  const currentQuestion = questions[currentIndex]
  const currentAnswers = currentQuestion ? (answers[currentQuestion.id] ?? []) : []

  const isLast = currentIndex === total - 1
  const canAdvance = currentAnswers.length > 0

  // Toggle an option for the current question (multi-select — a learner can
  // pick several styles that fit them; up to all 4).
  const toggleOption = (optionId: string) => {
    if (!currentQuestion) return
    setAnswers((prev) => {
      const qid = String(currentQuestion.id)
      const existing = prev[qid] ?? []
      const next = existing.includes(optionId)
        ? existing.filter((id) => id !== optionId)
        : [...existing, optionId]
      return { ...prev, [qid]: next }
    })
  }

  const goBack = () => {
    if (currentIndex > 0) setCurrentIndex((i) => i - 1)
  }

  const goNext = async () => {
    if (!canAdvance) return
    if (!isLast) {
      setCurrentIndex((i) => i + 1)
      return
    }

    // Final submission
    setIsSubmitting(true)
    try {
      const result = await submitMutation.mutateAsync({
        answers,
        isOfficial: true,
      })
      // Pass the result through sessionStorage so /result can render without
      // refetching (better UX, avoids a flash). Falls back to refetch.
      try {
        sessionStorage.setItem('vark.lastResult', JSON.stringify(result.result))
      } catch {
        // sessionStorage may be unavailable in some contexts — that's fine
      }
      router.push(resultHref)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : uz.form.error_generic)
      setIsSubmitting(false)
    }
  }

  // ─── Loading + empty states ───
  if (questionsQuery.isLoading) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-2xl items-center justify-center">
        <p className="font-mono text-[12px] uppercase tracking-widest text-ink-soft">
          Yuklanmoqda…
        </p>
      </div>
    )
  }

  if (!currentQuestion) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-2xl items-center justify-center">
        <p className="text-ink-muted">Savollar topilmadi.</p>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col">
      {/* Progress + skip */}
      <header className="mb-8 flex items-center justify-between gap-4">
        <div className="flex-1 max-w-xs">
          <Stepper current={currentIndex + 1} total={total} mode="bar" />
        </div>
        <button
          type="button"
          onClick={() => router.push(skipHref)}
          className="text-[13px] text-ink-soft hover:text-ink hover:underline shrink-0"
        >
          {uz.common.skip}
        </button>
      </header>

      {/* Question card */}
      <article className="rounded-[var(--radius)] border border-border bg-surface-card p-7 sm:p-9 shadow-[0_12px_32px_rgba(26,26,15,0.05)]">
        {/* Question context label */}
        {currentQuestion.context ? (
          <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.12em] text-orange">
            {currentQuestion.context}
          </p>
        ) : null}

        {/* Prompt */}
        <h1 className="font-display text-[26px] leading-[1.2] tracking-tight text-ink sm:text-[30px]">
          {currentQuestion.prompt}
        </h1>

        {/* Multi-select hint */}
        <p className="mt-3 text-[13px] italic text-ink-soft">
          Sizga mos keladigan barcha javoblarni tanlang (bir nechtasini ham)
        </p>

        {/* Options */}
        <div className="mt-7 flex flex-col gap-3">
          {(currentQuestion.options ?? []).map((option) => (
            <OptionCard
              key={option.id}
              letter={option.id.toUpperCase()}
              selected={currentAnswers.includes(option.id)}
              onClick={() => toggleOption(option.id)}
            >
              {option.label}
            </OptionCard>
          ))}
        </div>
      </article>

      {/* Navigation */}
      <nav className="mt-8 flex items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="md"
          onClick={goBack}
          disabled={currentIndex === 0}
        >
          ← {uz.vark.nav.back}
        </Button>

        <Button
          size="md"
          onClick={goNext}
          disabled={!canAdvance}
          loading={isSubmitting}
        >
          {isLast ? uz.vark.nav.finish : uz.vark.nav.next} →
        </Button>
      </nav>
    </div>
  )
}
