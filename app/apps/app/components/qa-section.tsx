'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Avatar, Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { MarkdownText } from '@/components/markdown-text'

/**
 * Q&A section for /explore/[id] page.
 *
 * Shows:
 *   - Ask question form (collapsed)
 *   - List of questions, sorted by votes
 *   - Click into question → full thread with answers
 */

type Props = {
  documentId: string
}

export function QASection({ documentId }: Props) {
  const [showAskForm, setShowAskForm] = useState(false)
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(null)

  const listQuery = trpc.qa.listQuestions.useQuery({ documentId })
  const myVotesQuery = trpc.qa.myVotes.useQuery({ documentId })

  const utils = trpc.useUtils()

  const questions = listQuery.data ?? []
  const myVotes = myVotesQuery.data ?? { question: {}, answer: {} }

  const refreshAll = () => {
    utils.qa.listQuestions.invalidate({ documentId })
    utils.qa.myVotes.invalidate({ documentId })
    if (expandedQuestionId) {
      utils.qa.getQuestion.invalidate({ questionId: expandedQuestionId })
    }
  }

  return (
    <section className="mb-10">
      <div className="flex items-baseline justify-between mb-4">
        <h2 className="font-display text-[20px] text-ink">
          Savol va javoblar
        </h2>
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft tabular-nums">
          {questions.length} ta
        </span>
      </div>

      {/* Ask form */}
      {showAskForm ? (
        <AskForm
          documentId={documentId}
          onCancel={() => setShowAskForm(false)}
          onAsked={() => {
            setShowAskForm(false)
            refreshAll()
          }}
        />
      ) : (
        <button
          type="button"
          onClick={() => setShowAskForm(true)}
          className="w-full mb-5 rounded-[var(--radius-sm)] border border-dashed border-border-strong bg-surface-card px-4 py-3 text-left text-[14px] text-ink-soft hover:border-ink-soft hover:text-ink transition-colors"
        >
          + Savol bering
        </button>
      )}

      {/* Questions list */}
      {listQuery.isLoading ? (
        <div className="space-y-2">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-20 rounded-[var(--radius-sm)] ilmmate-skeleton"
            />
          ))}
        </div>
      ) : questions.length === 0 ? (
        <p className="text-[13px] text-ink-soft text-center py-6">
          Hali savol berilmagan. Birinchi bo'lib siz so'rang.
        </p>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => (
            <QuestionCard
              key={q.id}
              question={q}
              myVote={myVotes.question[q.id]}
              expanded={expandedQuestionId === q.id}
              onToggle={() =>
                setExpandedQuestionId(
                  expandedQuestionId === q.id ? null : q.id,
                )
              }
              onChange={refreshAll}
            />
          ))}
        </div>
      )}
    </section>
  )
}

// ─── Ask form ──────────────────────────────────────────────

function AskForm({
  documentId,
  onCancel,
  onAsked,
}: {
  documentId: string
  onCancel: () => void
  onAsked: () => void
}) {
  const [body, setBody] = useState('')

  const mutation = trpc.qa.askQuestion.useMutation({
    onSuccess: () => {
      toast.success('Savol joylandi')
      onAsked()
    },
    onError: (err) => toast.error(err.message),
  })

  return (
    <section className="mb-5 rounded-[var(--radius-sm)] border border-border bg-surface-card p-4">
      <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
        Yangi savol (10-2000 belgi)
      </p>
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value.slice(0, 2000))}
        placeholder="Materialdagi qaysi qism tushunarsiz? Aniqroq savol bering..."
        rows={4}
        className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[13px] text-ink focus:outline-none focus:border-ink-soft resize-y mb-1"
      />
      <p className="mb-3 font-mono text-[10px] text-ink-soft">
        {body.length} / 2000
      </p>
      <div className="flex gap-2">
        <Button
          size="sm"
          onClick={() => {
            if (body.trim().length < 10) {
              toast.error("Savol kamida 10 ta belgi bo'lsin")
              return
            }
            mutation.mutate({ documentId, body: body.trim() })
          }}
          disabled={mutation.isPending || body.trim().length < 10}
          loading={mutation.isPending}
        >
          Yuborish
        </Button>
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Bekor qilish
        </Button>
      </div>
    </section>
  )
}

// ─── Question card (expandable) ─────────────────────────────

function QuestionCard({
  question,
  myVote,
  expanded,
  onToggle,
  onChange,
}: {
  question: {
    id: string
    body: string
    answerCount: number
    voteCount: number
    acceptedAnswerId: string | null
    createdAt: Date | string
    userId: string
    username: string | null
    name: string | null
    image: string | null
  }
  myVote: number | undefined
  expanded: boolean
  onToggle: () => void
  onChange: () => void
}) {
  const meQuery = trpc.user.me.useQuery(undefined, { staleTime: Infinity })
  const isMyQuestion = meQuery.data?.id === question.userId

  return (
    <article className="rounded-[var(--radius-sm)] border border-border bg-surface-card overflow-hidden">
      {/* Summary row — div with click, NOT button (to avoid nested button) */}
      <div className="flex items-start gap-3 p-4 hover:bg-surface/50 transition-colors">
        {/* Vote widget — its own clickable area, stops propagation */}
        <VoteWidget
          targetType="question"
          targetId={question.id}
          voteCount={question.voteCount}
          myVote={myVote}
          onChange={onChange}
          disabled={isMyQuestion}
        />

        {/* Body — clickable to expand */}
        <div
          role="button"
          tabIndex={0}
          onClick={onToggle}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onToggle()
            }
          }}
          className="min-w-0 flex-1 cursor-pointer text-left"
        >
          <p
            className={[
              'text-[14px] leading-relaxed text-ink',
              expanded ? '' : 'line-clamp-2',
            ].join(' ')}
          >
            {question.body}
          </p>
          <div className="mt-2 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft tabular-nums">
            <span>{question.answerCount} javob</span>
            {question.acceptedAnswerId ? (
              <span className="text-green-mid">✓ qabul qilingan</span>
            ) : null}
            <span>·</span>
            <span>@{question.username ?? "noma'lum"}</span>
            <span>·</span>
            <span>{formatDate(question.createdAt)}</span>
          </div>
        </div>

        <span
          className="shrink-0 text-ink-soft text-[14px] mt-1 cursor-pointer"
          onClick={onToggle}
          aria-hidden
        >
          {expanded ? '▾' : '▸'}
        </span>
      </div>

      {/* Expanded thread */}
      {expanded ? (
        <QuestionThread
          questionId={question.id}
          isMyQuestion={isMyQuestion}
          onChange={onChange}
        />
      ) : null}
    </article>
  )
}

// ─── Thread (expanded answers + form) ───────────────────────

function QuestionThread({
  questionId,
  isMyQuestion,
  onChange,
}: {
  questionId: string
  isMyQuestion: boolean
  onChange: () => void
}) {
  const detailQuery = trpc.qa.getQuestion.useQuery({ questionId })
  const myVotesQuery = trpc.qa.myVotes.useQuery(
    { documentId: detailQuery.data?.question.documentId ?? '' },
    { enabled: !!detailQuery.data?.question.documentId },
  )

  const [showAnswerForm, setShowAnswerForm] = useState(false)
  const [answerBody, setAnswerBody] = useState('')

  const answerMutation = trpc.qa.answer.useMutation({
    onSuccess: () => {
      toast.success('Javob joylandi')
      setAnswerBody('')
      setShowAnswerForm(false)
      onChange()
    },
    onError: (err) => toast.error(err.message),
  })

  const acceptMutation = trpc.qa.acceptAnswer.useMutation({
    onSuccess: () => {
      toast.success('Javob qabul qilindi')
      onChange()
    },
    onError: (err) => toast.error(err.message),
  })

  if (detailQuery.isLoading || !detailQuery.data) {
    return (
      <div className="border-t border-border p-4 text-[12px] text-ink-soft">
        Yuklanmoqda…
      </div>
    )
  }

  const answers = detailQuery.data.answers
  const acceptedId = detailQuery.data.question.acceptedAnswerId
  const myAnswerVotes = myVotesQuery.data?.answer ?? {}

  return (
    <div className="border-t border-border bg-cream/50 p-4">
      {answers.length === 0 ? (
        <p className="text-[13px] text-ink-soft text-center py-3">
          Hali javob yo'q. Birinchi bo'lib javob bering.
        </p>
      ) : (
        <div className="space-y-3 mb-4">
          {answers.map((a) => (
            <AnswerCard
              key={a.id}
              answer={a}
              isAccepted={a.id === acceptedId}
              canAccept={isMyQuestion}
              myVote={myAnswerVotes[a.id]}
              onAccept={() =>
                acceptMutation.mutate({
                  questionId,
                  // If already accepted, un-accept
                  answerId: a.id === acceptedId ? null : a.id,
                })
              }
              onChange={onChange}
            />
          ))}
        </div>
      )}

      {showAnswerForm ? (
        <div className="rounded-[var(--radius-sm)] border border-border bg-surface-card p-3">
          <textarea
            value={answerBody}
            onChange={(e) => setAnswerBody(e.target.value.slice(0, 3000))}
            placeholder="Javobingizni yozing..."
            rows={3}
            className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[13px] text-ink focus:outline-none focus:border-ink-soft resize-y mb-2"
          />
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-[10px] text-ink-soft">
              {answerBody.length} / 3000
            </p>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => {
                  if (answerBody.trim().length < 5) {
                    toast.error("Javob kamida 5 ta belgi bo'lsin")
                    return
                  }
                  answerMutation.mutate({
                    questionId,
                    body: answerBody.trim(),
                  })
                }}
                disabled={
                  answerMutation.isPending || answerBody.trim().length < 5
                }
                loading={answerMutation.isPending}
              >
                Yuborish
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAnswerForm(false)}
              >
                Bekor
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setShowAnswerForm(true)}
          className="w-full rounded-[var(--radius-sm)] border border-dashed border-border-strong bg-cream px-3 py-2 text-left text-[13px] text-ink-soft hover:border-ink-soft hover:text-ink transition-colors"
        >
          + Javob bering
        </button>
      )}
    </div>
  )
}

// ─── Answer card ────────────────────────────────────────────

function AnswerCard({
  answer,
  isAccepted,
  canAccept,
  myVote,
  onAccept,
  onChange,
}: {
  answer: {
    id: string
    body: string
    voteCount: number
    createdAt: Date | string
    userId: string
    username: string | null
    name: string | null
    image: string | null
  }
  isAccepted: boolean
  canAccept: boolean
  myVote: number | undefined
  onAccept: () => void
  onChange: () => void
}) {
  return (
    <div
      className={[
        'flex items-start gap-3 rounded-[var(--radius-sm)] border p-3',
        isAccepted
          ? 'border-green-mid bg-green-light/20'
          : 'border-border bg-surface-card',
      ].join(' ')}
    >
      <VoteWidget
        targetType="answer"
        targetId={answer.id}
        voteCount={answer.voteCount}
        myVote={myVote}
        onChange={onChange}
        compact
      />

      <div className="min-w-0 flex-1">
        {isAccepted ? (
          <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.1em] text-green-dark">
            ✓ Qabul qilingan javob
          </p>
        ) : null}
        <div className="text-[13px] leading-relaxed text-ink">
          <MarkdownText text={answer.body} />
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft tabular-nums">
          <span>
            @{answer.username ?? "noma'lum"} · {formatDate(answer.createdAt)}
          </span>
          {canAccept ? (
            <button
              type="button"
              onClick={onAccept}
              className={[
                'rounded-pill px-2 py-0.5 text-[10px] uppercase tracking-[0.08em] transition-colors',
                isAccepted
                  ? 'bg-green-mid text-cream'
                  : 'bg-cream border border-border hover:border-ink-soft text-ink',
              ].join(' ')}
            >
              {isAccepted ? "qabul qilindi" : "qabul qilish"}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}

// ─── Vote widget (up/down arrows + count) ───────────────────

function VoteWidget({
  targetType,
  targetId,
  voteCount,
  myVote,
  onChange,
  disabled,
  compact,
}: {
  targetType: 'question' | 'answer'
  targetId: string
  voteCount: number
  myVote: number | undefined
  onChange: () => void
  disabled?: boolean
  compact?: boolean
}) {
  const mutation = trpc.qa.vote.useMutation({
    onSuccess: () => onChange(),
    onError: (err) => toast.error(err.message),
  })

  const doVote = (value: 1 | -1) => {
    if (disabled) return
    mutation.mutate({ targetType, targetId, value })
  }

  const size = compact ? 'text-[14px]' : 'text-[16px]'

  return (
    <div className="shrink-0 flex flex-col items-center gap-0.5 select-none">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          doVote(1)
        }}
        disabled={disabled || mutation.isPending}
        aria-label="Upvote"
        className={[
          'leading-none transition-colors',
          size,
          myVote === 1 ? 'text-green-mid' : 'text-ink-soft hover:text-ink',
          disabled ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer',
        ].join(' ')}
      >
        ▲
      </button>
      <span
        className={[
          'font-mono tabular-nums leading-none',
          compact ? 'text-[11px]' : 'text-[13px]',
          voteCount > 0
            ? 'text-ink'
            : voteCount < 0
              ? 'text-orange'
              : 'text-ink-soft',
        ].join(' ')}
      >
        {voteCount}
      </span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          doVote(-1)
        }}
        disabled={disabled || mutation.isPending}
        aria-label="Downvote"
        className={[
          'leading-none transition-colors',
          size,
          myVote === -1 ? 'text-orange' : 'text-ink-soft hover:text-ink',
          disabled ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer',
        ].join(' ')}
      >
        ▼
      </button>
    </div>
  )
}

function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000)
  if (seconds < 60) return 'hozir'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} daq`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} soat`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} kun`
  return d.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short' })
}
