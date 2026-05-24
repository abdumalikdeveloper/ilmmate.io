'use client'

import { useState } from 'react'
import { Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

type Question = {
  prompt: string
  options: string[]
  correctIndex: number
  explanation?: string
}

/**
 * ClassQuizzes — assigned quizzes for a class.
 *   - Owner: assign a new quiz from a shared material
 *   - Members: take a quiz, see their score, view results board
 */
export function ClassQuizzes({
  classId,
  isOwner,
}: {
  classId: string
  isOwner: boolean
}) {
  const utils = trpc.useUtils()
  const [assigning, setAssigning] = useState(false)
  const [takingId, setTakingId] = useState<string | null>(null)
  const [resultsId, setResultsId] = useState<string | null>(null)

  const listQuery = trpc.class.listQuizzes.useQuery({ classId })
  const materialsQuery = trpc.class.listMaterials.useQuery(
    { classId },
    { enabled: assigning },
  )
  const assign = trpc.class.assignQuiz.useMutation({
    onSuccess: () => {
      toast.success('Test berildi')
      utils.class.listQuizzes.invalidate({ classId })
      setAssigning(false)
    },
    onError: (e) => toast.error(e.message),
  })

  const quizzes = listQuery.data ?? []

  if (takingId) {
    return <TakeQuiz classQuizId={takingId} onDone={() => {
      setTakingId(null)
      utils.class.listQuizzes.invalidate({ classId })
    }} />
  }

  if (resultsId) {
    return <QuizResults classQuizId={resultsId} onBack={() => setResultsId(null)} />
  }

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-[20px] text-ink">Testlar</h2>
        {isOwner ? (
          <Button variant="ghost" onClick={() => setAssigning((a) => !a)}>
            {assigning ? 'Yopish' : '+ Test berish'}
          </Button>
        ) : null}
      </div>

      {assigning ? (
        <div className="mb-5 rounded-2xl border border-border bg-cream p-4">
          <p className="mb-3 text-[13px] text-ink-muted">
            Ulashilgan materialdan test yarating (AI 10 ta savol tuzadi):
          </p>
          {materialsQuery.isLoading ? (
            <div className="ilmmate-skeleton h-10 rounded-lg" />
          ) : (materialsQuery.data?.length ?? 0) === 0 ? (
            <p className="text-[13px] text-ink-soft">
              Avval material ulashing.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {materialsQuery.data!.map((m) => (
                <li key={m.id}>
                  <button
                    onClick={() =>
                      assign.mutate({ classId, documentId: m.documentId })
                    }
                    disabled={assign.isPending}
                    className="flex w-full items-center justify-between rounded-lg border border-border bg-surface px-3 py-2 text-left text-[13px] text-ink transition-colors hover:border-green-mid disabled:opacity-50"
                  >
                    <span className="truncate">{m.title}</span>
                    <span className="ml-2 shrink-0 font-mono text-[10px] uppercase text-ink-soft">
                      {assign.isPending ? '…' : 'Tanlash'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {listQuery.isLoading ? (
        <div className="ilmmate-skeleton h-16 rounded-xl" />
      ) : quizzes.length === 0 ? (
        <p className="py-8 text-center text-[13px] text-ink-soft">
          Hali test berilmagan.
        </p>
      ) : (
        <ul className="space-y-2">
          {quizzes.map((q) => (
            <li
              key={q.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-cream px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] text-ink">{q.title}</p>
                {q.myScore !== null ? (
                  <p className="mt-0.5 font-mono text-[11px] text-green-mid">
                    Natijangiz: {q.myScore}%
                  </p>
                ) : (
                  <p className="mt-0.5 font-mono text-[11px] text-ink-soft">
                    Ishlanmagan
                  </p>
                )}
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  onClick={() => setTakingId(q.id)}
                  className="font-mono text-[10px] uppercase tracking-wide text-green-mid hover:underline"
                >
                  {q.myScore !== null ? 'Qayta' : 'Ishlash'}
                </button>
                <button
                  onClick={() => setResultsId(q.id)}
                  className="font-mono text-[10px] uppercase tracking-wide text-ink-soft hover:text-ink"
                >
                  Natijalar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Inline quiz-taking flow. */
function TakeQuiz({
  classQuizId,
  onDone,
}: {
  classQuizId: string
  onDone: () => void
}) {
  const quizQuery = trpc.class.getQuiz.useQuery({ classQuizId })
  const submit = trpc.class.submitQuiz.useMutation()
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [submitted, setSubmitted] = useState<{ scorePct: number } | null>(null)

  const questions = (quizQuery.data?.questions as Question[] | undefined) ?? []

  async function handleSubmit() {
    let correct = 0
    questions.forEach((q, i) => {
      if (answers[i] === q.correctIndex) correct++
    })
    try {
      const res = await submit.mutateAsync({
        classQuizId,
        correctCount: correct,
        totalCount: questions.length,
      })
      setSubmitted({ scorePct: res.scorePct })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Xatolik')
    }
  }

  if (quizQuery.isLoading) {
    return <div className="ilmmate-skeleton h-40 rounded-xl" />
  }

  if (submitted) {
    return (
      <div className="rounded-2xl border border-border bg-cream p-6 text-center">
        <p className="font-display text-[32px] text-green-mid">
          {submitted.scorePct}%
        </p>
        <p className="mt-2 text-[14px] text-ink-muted">Test yakunlandi</p>
        <Button className="mt-5" onClick={onDone}>
          Ortga
        </Button>
      </div>
    )
  }

  const allAnswered = questions.every((_, i) => answers[i] !== undefined)

  return (
    <div className="space-y-5">
      <button
        onClick={onDone}
        className="font-mono text-[11px] uppercase tracking-wide text-ink-soft hover:text-ink"
      >
        ← Ortga
      </button>
      <h2 className="font-display text-[20px] text-ink">
        {quizQuery.data?.title}
      </h2>
      {questions.map((q, i) => (
        <div key={i} className="rounded-xl border border-border bg-cream p-4">
          <p className="mb-3 text-[14px] text-ink">
            {i + 1}. {q.prompt}
          </p>
          <div className="space-y-1.5">
            {q.options.map((opt, oi) => (
              <button
                key={oi}
                onClick={() => setAnswers((a) => ({ ...a, [i]: oi }))}
                className={[
                  'block w-full rounded-lg border px-3 py-2 text-left text-[13px] transition-colors',
                  answers[i] === oi
                    ? 'border-green-mid bg-green-mid/10 text-ink'
                    : 'border-border bg-surface text-ink hover:border-ink-soft',
                ].join(' ')}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      ))}
      <Button
        onClick={handleSubmit}
        disabled={!allAnswered || submit.isPending}
        className="w-full"
      >
        {submit.isPending ? 'Tekshirilmoqda…' : 'Yakunlash'}
      </Button>
    </div>
  )
}

/** Results board for a quiz. */
function QuizResults({
  classQuizId,
  onBack,
}: {
  classQuizId: string
  onBack: () => void
}) {
  const q = trpc.class.quizResults.useQuery({ classQuizId })
  const results = q.data?.results ?? []

  return (
    <div className="space-y-4">
      <button
        onClick={onBack}
        className="font-mono text-[11px] uppercase tracking-wide text-ink-soft hover:text-ink"
      >
        ← Ortga
      </button>
      <h2 className="font-display text-[20px] text-ink">{q.data?.title}</h2>
      {q.isLoading ? (
        <div className="ilmmate-skeleton h-24 rounded-xl" />
      ) : results.length === 0 ? (
        <p className="py-6 text-center text-[13px] text-ink-soft">
          Hali hech kim ishlamagan.
        </p>
      ) : (
        <ol className="space-y-1.5">
          {results.map((r, i) => (
            <li
              key={r.userId}
              className="flex items-center justify-between rounded-lg border border-border bg-cream px-4 py-2.5"
            >
              <span className="flex items-center gap-3">
                <span className="font-mono text-[12px] tabular-nums text-ink-soft">
                  {i + 1}
                </span>
                <span className="text-[14px] text-ink">{r.username}</span>
              </span>
              <span className="font-display text-[16px] tabular-nums text-green-mid">
                {r.scorePct}%
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
