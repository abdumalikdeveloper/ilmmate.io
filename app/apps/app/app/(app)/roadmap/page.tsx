'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { EmptyState } from '@/components/empty-state'
import { RoadmapPublishDialog } from '@/components/roadmap-publish-dialog'

/**
 * Roadmap page — view the user's active AI-generated learning plan.
 *
 * If no active plan: shows the creation form.
 * If active plan: shows day-by-day list with completion tracking.
 */

type Level = 'beginner' | 'intermediate' | 'advanced'

export default function RoadmapPage() {
  const activeQuery = trpc.roadmap.getActive.useQuery()
  const utils = trpc.useUtils()

  const [showForm, setShowForm] = useState(false)

  if (activeQuery.isLoading) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <p className="font-mono text-[12px] uppercase tracking-widest text-ink-soft">
          Yuklanmoqda…
        </p>
      </main>
    )
  }

  // No active roadmap → show form or empty state
  if (!activeQuery.data || showForm) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-10">
        <header className="mb-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
            Yo'l xaritasi
          </p>
          <h1 className="mt-1 font-display text-[36px] leading-tight tracking-tight text-ink">
            Shaxsiy <em className="italic text-green-mid">reja</em>
          </h1>
          <p className="mt-2 text-[14px] text-ink-muted">
            Maqsadingizni ayting — sizga aniq kun-bo'yi reja tuzib beraman.
          </p>
        </header>

        <CreateForm
          onCancel={
            activeQuery.data ? () => setShowForm(false) : undefined
          }
          onSuccess={() => {
            setShowForm(false)
            utils.roadmap.getActive.invalidate()
          }}
        />

        <div className="mt-8 pt-6 border-t border-dashed border-border text-center">
          <p className="text-[13px] text-ink-muted mb-2">
            yoki boshqa o'quvchilarning rejalaridan birini tanlang
          </p>
          <Link
            href="/roadmaps-public"
            className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink hover:text-ink-soft no-underline"
          >
            Ommaviy rejalarni ko'rish →
          </Link>
        </div>
      </main>
    )
  }

  // Show active roadmap
  return <ActiveRoadmap data={activeQuery.data} onNewPlan={() => setShowForm(true)} />
}

// ─── Create form ─────────────────────────────────────────────

function CreateForm({
  onCancel,
  onSuccess,
}: {
  onCancel?: () => void
  onSuccess: () => void
}) {
  const [goal, setGoal] = useState('')
  const [durationDays, setDurationDays] = useState(30)
  const [dailyMinutes, setDailyMinutes] = useState(45)
  const [level, setLevel] = useState<Level>('intermediate')
  const [context, setContext] = useState('')

  const createMutation = trpc.roadmap.create.useMutation({
    onSuccess: () => {
      toast.success("Reja tayyor!")
      onSuccess()
    },
    onError: (err) => toast.error(err.message),
  })

  const handleSubmit = () => {
    if (goal.trim().length < 5) {
      toast.error('Maqsadni aniqroq yozing')
      return
    }
    createMutation.mutate({
      goal: goal.trim(),
      durationDays,
      dailyMinutes,
      level,
      context: context.trim() || undefined,
    })
  }

  return (
    <section className="space-y-6">
      <div>
        <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft mb-2">
          Maqsadingiz
        </label>
        <textarea
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="Masalan: 'Kimyo imtihoniga tayyorlanish' yoki 'Python asoslarini o'rganish'"
          rows={2}
          className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-4 py-3 text-[14px] text-ink resize-none focus:border-ink-soft focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft mb-2">
            Necha kun
          </label>
          <input
            type="number"
            min={7}
            max={90}
            value={durationDays}
            onChange={(e) => setDurationDays(Number(e.target.value))}
            className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-4 py-2 text-[14px] text-ink focus:border-ink-soft focus:outline-none"
          />
          <p className="mt-1 font-mono text-[10px] text-ink-soft">7-90 kun</p>
        </div>
        <div>
          <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft mb-2">
            Kuniga vaqt
          </label>
          <input
            type="number"
            min={15}
            max={180}
            step={5}
            value={dailyMinutes}
            onChange={(e) => setDailyMinutes(Number(e.target.value))}
            className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-4 py-2 text-[14px] text-ink focus:border-ink-soft focus:outline-none"
          />
          <p className="mt-1 font-mono text-[10px] text-ink-soft">daqiqa</p>
        </div>
      </div>

      <div>
        <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft mb-2">
          Sizning darajangiz
        </label>
        <div className="flex flex-wrap gap-2">
          {(['beginner', 'intermediate', 'advanced'] as Level[]).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevel(lvl)}
              className={[
                'rounded-pill px-4 py-2 text-[13px] font-medium transition-colors',
                level === lvl
                  ? 'bg-ink text-cream'
                  : 'bg-surface-card text-ink-muted border border-border hover:border-ink-soft',
              ].join(' ')}
            >
              {lvl === 'beginner'
                ? 'Boshlovchi'
                : lvl === 'intermediate'
                  ? "O'rta"
                  : "Ilg'or"}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft mb-2">
          Qo'shimcha ma'lumot <span className="text-ink-soft">(ixtiyoriy)</span>
        </label>
        <textarea
          value={context}
          onChange={(e) => setContext(e.target.value)}
          placeholder="Masalan: 'Algebrani bilaman, lekin geometriya zaif'"
          rows={2}
          className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-4 py-3 text-[14px] text-ink resize-none focus:border-ink-soft focus:outline-none"
        />
      </div>

      <div className="flex gap-3 flex-wrap pt-2">
        <Button
          size="md"
          onClick={handleSubmit}
          disabled={createMutation.isPending}
          loading={createMutation.isPending}
        >
          {createMutation.isPending ? 'Yaratilmoqda…' : "Reja tuzish →"}
        </Button>
        {onCancel ? (
          <Button variant="ghost" size="md" onClick={onCancel}>
            Bekor qilish
          </Button>
        ) : null}
      </div>

      <p className="text-[12px] text-ink-soft pt-3 border-t border-dashed border-border">
        AI ~15 soniyada reja tuzadi. Hozirgi aktiv rejangiz arxivlanadi.
      </p>
    </section>
  )
}

// ─── Active roadmap view ────────────────────────────────────

function ActiveRoadmap({
  data,
  onNewPlan,
}: {
  data: NonNullable<ReturnType<typeof trpc.roadmap.getActive.useQuery>['data']>
  onNewPlan: () => void
}) {
  const utils = trpc.useUtils()
  const completedSet = new Set(data.completedDays)
  const progress = Math.round(
    (data.completedDays.length / data.durationDays) * 100,
  )

  const [publishDialogOpen, setPublishDialogOpen] = useState(false)

  const markMutation = trpc.roadmap.markDayComplete.useMutation({
    onSuccess: (res) => {
      if (res.finished) {
        toast.success('Tabriklaymiz! Reja yakunlandi 🎉')
      } else {
        toast.success("Kun belgilandi")
      }
      utils.roadmap.getActive.invalidate()
    },
    onError: (err) => toast.error(err.message),
  })

  const abandonMutation = trpc.roadmap.abandon.useMutation({
    onSuccess: () => {
      utils.roadmap.getActive.invalidate()
    },
    onError: (err) => toast.error(err.message),
  })

  const handleAbandon = () => {
    if (!confirm("Joriy rejani bekor qilish? Yangi reja tuzish mumkin bo'ladi.")) return
    abandonMutation.mutate({ roadmapId: data.id })
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          Yo'l xaritasi
        </p>
        <h1 className="mt-1 font-display text-[34px] leading-tight tracking-tight text-ink">
          {data.title}
        </h1>
        <p className="mt-2 text-[14px] text-ink-muted">{data.plan.overview}</p>
      </header>

      {/* Progress */}
      <section className="mb-8 rounded-[var(--radius-sm)] border border-border bg-surface-card p-5">
        <div className="flex items-baseline justify-between mb-3">
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
            Jarayon
          </span>
          <span className="font-display text-[24px] text-ink tabular-nums">
            {progress}%
          </span>
        </div>
        <div className="h-2 rounded-pill bg-surface overflow-hidden">
          <div
            className="h-full rounded-pill bg-green-mid transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
          {data.completedDays.length} / {data.durationDays} kun · bugun {data.todayDay}-kun
        </p>
      </section>

      {/* Day list */}
      <section className="space-y-2 mb-10">
        {data.plan.days.map((day) => {
          const done = completedSet.has(day.dayNumber)
          const isToday = day.dayNumber === data.todayDay
          const isPast = day.dayNumber < data.todayDay
          const isFuture = day.dayNumber > data.todayDay

          return (
            <article
              key={day.dayNumber}
              className={[
                'rounded-[var(--radius-sm)] border px-5 py-4 transition-all',
                done
                  ? 'border-green-mid bg-green-light/30'
                  : isToday
                    ? 'border-orange bg-yellow-soft/40'
                    : isFuture
                      ? 'border-border bg-surface-card opacity-60'
                      : 'border-border bg-surface-card',
              ].join(' ')}
            >
              <div className="flex items-center gap-4">
                <div
                  className="shrink-0 flex items-center justify-center w-9 h-9 rounded-full font-mono text-[12px] font-medium tabular-nums"
                  style={{
                    background: done
                      ? 'var(--color-green-mid)'
                      : isToday
                        ? 'var(--color-orange)'
                        : 'var(--color-surface)',
                    color: done || isToday ? 'var(--color-cream)' : 'var(--color-ink-soft)',
                    border: `1px solid ${done ? 'var(--color-green-mid)' : isToday ? 'var(--color-orange)' : 'var(--color-border)'}`,
                  }}
                >
                  {done ? '✓' : day.dayNumber}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-display text-[15px] text-ink">
                      {day.title}
                    </p>
                    <span
                      className="font-mono text-[9px] uppercase tracking-[0.12em] px-2 py-0.5 rounded-pill"
                      style={{
                        background: phaseColor(day.phase),
                        color: 'var(--color-ink)',
                      }}
                    >
                      {phaseLabel(day.phase)}
                    </span>
                  </div>
                </div>

                {!done && (isToday || isPast) ? (
                  <button
                    type="button"
                    onClick={() =>
                      markMutation.mutate({
                        roadmapId: data.id,
                        dayNumber: day.dayNumber,
                      })
                    }
                    disabled={markMutation.isPending}
                    className="shrink-0 rounded-pill bg-ink text-cream px-3 py-1 text-[11px] font-mono uppercase tracking-[0.08em] disabled:opacity-50"
                  >
                    Bajardim
                  </button>
                ) : null}
              </div>

              <ul className="mt-3 ml-12 space-y-1.5">
                {day.tasks.map((task, i) => (
                  <li key={i} className="flex gap-2 text-[13px] text-ink-muted leading-relaxed">
                    <span className="text-ink-soft mt-0.5">·</span>
                    <span>{task}</span>
                  </li>
                ))}
              </ul>
            </article>
          )
        })}
      </section>

      <div className="flex gap-3 flex-wrap pt-6 border-t border-border">
        <Button variant="ghost" size="sm" onClick={onNewPlan}>
          Yangi reja tuzish
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setPublishDialogOpen(true)}
        >
          {data.isPublic ? 'Ommaviy · boshqarish' : 'Ommaviy qilish'}
        </Button>
        <Button variant="ghost" size="sm" onClick={handleAbandon}>
          Bekor qilish
        </Button>
      </div>

      {publishDialogOpen ? (
        <RoadmapPublishDialog
          roadmapId={data.id}
          isPublic={data.isPublic}
          currentDescription={data.publicDescription}
          onClose={() => setPublishDialogOpen(false)}
          onChanged={() => {
            setPublishDialogOpen(false)
            utils.roadmap.getActive.invalidate()
          }}
        />
      ) : null}
    </main>
  )
}

function phaseLabel(p: 'asoslar' | 'amaliyot' | 'takrorlash' | 'imtihon'): string {
  return p === 'asoslar'
    ? 'Asos'
    : p === 'amaliyot'
      ? 'Amaliyot'
      : p === 'takrorlash'
        ? 'Takror'
        : 'Imtihon'
}

function phaseColor(p: string): string {
  switch (p) {
    case 'asoslar':
      return 'var(--color-yellow-soft)'
    case 'amaliyot':
      return 'var(--color-green-light)'
    case 'takrorlash':
      return 'var(--color-orange-soft, #FFD494)'
    case 'imtihon':
      return 'var(--color-green-mid)'
    default:
      return 'var(--color-surface)'
  }
}
