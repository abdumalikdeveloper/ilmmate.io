'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Avatar, Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { EmptyState } from '@/components/empty-state'

/**
 * /buddies — find study partners.
 *
 * Flow:
 *   1. User sets intent (goal + subject + bio)
 *   2. System shows matches scored by similarity
 *   3. User can DM matches who also have intent
 */

const GOAL_OPTIONS = [
  { value: 'dtm', label: 'DTM' },
  { value: 'ielts', label: 'IELTS' },
  { value: 'sat', label: 'SAT' },
  { value: 'school', label: "Maktab/Universitet" },
  { value: 'self_study', label: 'Mustaqil o\'rganish' },
  { value: 'other', label: 'Boshqa' },
] as const

const GOAL_LABEL: Record<string, string> = Object.fromEntries(
  GOAL_OPTIONS.map((o) => [o.value, o.label]),
)

export default function BuddiesPage() {
  const [editing, setEditing] = useState(false)

  const intentQuery = trpc.buddy.myIntent.useQuery()
  const matchesQuery = trpc.buddy.findMatches.useQuery()
  const utils = trpc.useUtils()

  const intent = intentQuery.data
  const matches = matchesQuery.data?.matches ?? []
  const needsIntent = matchesQuery.data?.needsIntent ?? !intent

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          O'qish hamrohlari
        </p>
        <h1 className="mt-1 font-display text-[36px] leading-tight tracking-tight text-ink">
          Study <em className="italic text-green-mid">buddies</em>
        </h1>
        <p className="mt-2 text-[14px] text-ink-muted max-w-prose">
          Bir xil maqsadli odamlarni toping va birga o'rganing. Bir-biringizga
          xabar yozish uchun ikkalangiz ham bu yerda faol bo'lishingiz kerak.
        </p>
      </header>

      {/* Intent form / display */}
      {editing || needsIntent ? (
        <IntentForm
          existing={intent}
          onSaved={() => {
            setEditing(false)
            utils.buddy.myIntent.invalidate()
            utils.buddy.findMatches.invalidate()
          }}
          onCancel={intent ? () => setEditing(false) : undefined}
        />
      ) : intent ? (
        <section className="mb-8 rounded-[var(--radius)] border border-border bg-surface-card p-5">
          <div className="flex items-baseline justify-between gap-3 mb-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
              Sizning profilingiz
            </p>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft hover:text-ink"
            >
              tahrirlash
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] bg-yellow-soft text-orange px-2 py-0.5 rounded-pill">
              {intent.goal === 'other'
                ? (intent.goalCustom ?? 'Boshqa')
                : (GOAL_LABEL[intent.goal] ?? intent.goal)}
            </span>
            {intent.subject ? (
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] bg-surface text-ink-soft px-2 py-0.5 rounded-pill">
                {intent.subject}
              </span>
            ) : null}
            <span
              className={[
                'font-mono text-[10px] uppercase tracking-[0.08em] px-2 py-0.5 rounded-pill',
                intent.isActive === 1
                  ? 'bg-green-light text-green-dark border border-green-mid'
                  : 'bg-surface text-ink-soft border border-border',
              ].join(' ')}
            >
              {intent.isActive === 1 ? '● faol' : '○ to\'xtatilgan'}
            </span>
          </div>
          {intent.bio ? (
            <p className="text-[13px] text-ink-muted leading-relaxed">
              {intent.bio}
            </p>
          ) : null}
        </section>
      ) : null}

      {/* Matches */}
      {!needsIntent ? (
        <section>
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
            Sizga mos odamlar ({matches.length})
          </p>

          {matchesQuery.isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-28 rounded-[var(--radius-sm)] ilmmate-skeleton"
                />
              ))}
            </div>
          ) : matches.length === 0 ? (
            <EmptyState
              variant="plain"
              icon="∅"
              title="Hozircha mos odam yo'q"
              description="Ko'proq odam profilini to'ldirgach paydo bo'lishadi. Tez-tez tekshirib turing."
            />
          ) : (
            <div className="space-y-3">
              {matches.map((m) => (
                <MatchCard key={m.userId} m={m} />
              ))}
            </div>
          )}
        </section>
      ) : null}
    </main>
  )
}

function IntentForm({
  existing,
  onSaved,
  onCancel,
}: {
  existing: {
    goal: string
    goalCustom?: string | null
    subject: string | null
    bio: string | null
    isActive: number
  } | null | undefined
  onSaved: () => void
  onCancel?: () => void
}) {
  const [goal, setGoal] = useState(existing?.goal ?? 'dtm')
  const [goalCustom, setGoalCustom] = useState(existing?.goalCustom ?? '')
  const [subject, setSubject] = useState(existing?.subject ?? '')
  const [bio, setBio] = useState(existing?.bio ?? '')
  const [isActive, setIsActive] = useState(existing?.isActive !== 0)

  const mutation = trpc.buddy.setIntent.useMutation({
    onSuccess: () => {
      toast.success('Saqlandi')
      onSaved()
    },
    onError: (err) => toast.error(err.message),
  })

  return (
    <section className="mb-8 rounded-[var(--radius)] border border-border bg-surface-card p-6">
      <div className="mb-4 flex items-baseline justify-between">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          {existing ? 'Profilni tahrirlash' : "Birinchi bo'lib profilingizni to'ldiring"}
        </p>
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="text-ink-soft hover:text-ink text-[11px] font-mono uppercase tracking-[0.08em]"
          >
            yopish
          </button>
        ) : null}
      </div>

      <label className="block mb-2 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
        Maqsad
      </label>
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {GOAL_OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => setGoal(o.value)}
            className={[
              'rounded-xl border px-3 py-3 text-left text-[13px] font-medium transition-all',
              goal === o.value
                ? 'border-green-mid bg-green-mid/10 text-ink shadow-[0_2px_10px_rgba(70,132,50,0.12)]'
                : 'border-border bg-cream text-ink-muted hover:border-ink-soft hover:text-ink',
            ].join(' ')}
          >
            {o.label}
          </button>
        ))}
      </div>

      {/* Custom goal input when "Boshqa" is selected */}
      {goal === 'other' ? (
        <div className="mb-4">
          <label className="block mb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
            Maqsadingizni yozing
          </label>
          <input
            type="text"
            value={goalCustom}
            onChange={(e) => setGoalCustom(e.target.value.slice(0, 60))}
            placeholder="Masalan: Frontend dasturlash, TOEFL, biznes ingliz tili"
            className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[14px] text-ink focus:outline-none focus:border-green-mid"
            autoFocus
          />
          <p className="mt-1 font-mono text-[10px] text-ink-soft">
            {goalCustom.length} / 60
          </p>
        </div>
      ) : null}

      <label className="block mb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
        Fan / mavzu <span className="text-ink-soft">(ixtiyoriy)</span>
      </label>
      <input
        type="text"
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        placeholder="Masalan: Matematika, IELTS Speaking"
        className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[14px] text-ink focus:outline-none focus:border-ink-soft mb-4"
      />

      <label className="block mb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
        O'zingiz haqida qisqacha <span className="text-ink-soft">(300 belgi)</span>
      </label>
      <textarea
        value={bio}
        onChange={(e) => setBio(e.target.value.slice(0, 300))}
        placeholder="Qaysi mavzularda yordam beraman / qanday do'st izlamoqdaman..."
        rows={3}
        className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[13px] text-ink focus:outline-none focus:border-ink-soft resize-y mb-1"
      />
      <p className="mb-4 font-mono text-[10px] text-ink-soft">
        {bio.length} / 300
      </p>

      <label className="flex items-center gap-2 mb-5">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
        />
        <span className="text-[13px] text-ink">
          Faol — boshqalar meni topa olsin
        </span>
      </label>

      <div className="flex gap-2">
        <Button
          size="md"
          onClick={() => {
            if (goal === 'other' && !goalCustom.trim()) {
              toast.error('Maqsadingizni yozing')
              return
            }
            mutation.mutate({
              goal: goal as any,
              goalCustom: goal === 'other' ? goalCustom.trim() : undefined,
              subject: subject.trim() || undefined,
              bio: bio.trim() || undefined,
              isActive,
            })
          }}
          disabled={mutation.isPending}
          loading={mutation.isPending}
        >
          Saqlash
        </Button>
        {onCancel ? (
          <Button variant="ghost" size="md" onClick={onCancel}>
            Bekor qilish
          </Button>
        ) : null}
      </div>
    </section>
  )
}

function MatchCard({
  m,
}: {
  m: {
    userId: string
    username: string | null
    name: string | null
    image: string | null
    goal: string
    goalCustom?: string | null
    subject: string | null
    bio: string | null
    city: string | null
    grade: string | null
    score: number
    reasons: string[]
  }
}) {
  return (
    <article className="group rounded-2xl border border-border bg-surface-card p-4 transition-all hover:border-border-strong hover:shadow-[0_4px_16px_rgba(26,26,15,0.06)]">
      <div className="flex items-start gap-3 mb-3">
        <Link href={`/u/${m.username}`} className="shrink-0 no-underline">
          <Avatar
            size="md"
            name={m.name ?? m.username ?? '?'}
            src={m.image ?? undefined}
          />
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            href={`/u/${m.username}`}
            className="block font-display text-[15px] text-ink leading-tight no-underline hover:underline"
          >
            {m.name ?? m.username}
          </Link>
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft mb-1">
            @{m.username}
            {m.city ? ` · ${m.city}` : ''}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 mb-1">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] bg-yellow-soft text-orange px-1.5 py-0.5 rounded-pill">
              {m.goal === 'other'
                ? (m.goalCustom ?? 'Boshqa')
                : (GOAL_LABEL[m.goal] ?? m.goal)}
            </span>
            {m.subject ? (
              <span className="font-mono text-[10px] uppercase tracking-[0.08em] bg-surface text-ink-soft px-1.5 py-0.5 rounded-pill">
                {m.subject}
              </span>
            ) : null}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-display text-[20px] text-orange tabular-nums leading-none">
            {m.score}
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft mt-0.5">
            ball
          </p>
        </div>
      </div>

      {m.bio ? (
        <p className="text-[13px] text-ink-muted leading-relaxed mb-3">
          {m.bio}
        </p>
      ) : null}

      {m.reasons.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {m.reasons.map((r) => (
            <span
              key={r}
              className="font-mono text-[10px] uppercase tracking-[0.08em] text-green-dark"
            >
              ✓ {r}
            </span>
          ))}
        </div>
      ) : null}

      <div className="flex gap-2">
        <Link href={`/messages/${m.username}`}>
          <Button size="sm">Xabar yozish →</Button>
        </Link>
        <Link href={`/u/${m.username}`}>
          <Button variant="ghost" size="sm">
            Profilni ko'rish
          </Button>
        </Link>
      </div>
    </article>
  )
}
