'use client'

import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Avatar, Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

type RoadmapDay = {
  dayNumber: number
  title: string
  tasks: Array<{ description: string; minutes?: number }>
}

type Plan = {
  title?: string
  overview?: string
  days: RoadmapDay[]
}

export default function PublicRoadmapDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const utils = trpc.useUtils()

  const query = trpc.roadmap.getPublic.useQuery({ roadmapId: params.id })
  const meQuery = trpc.user.me.useQuery(undefined, { staleTime: Infinity })

  const forkMutation = trpc.roadmap.fork.useMutation({
    onSuccess: (res) => {
      toast.success("Reja qabul qilindi! Endi sizniki.")
      utils.roadmap.getActive.invalidate()
      router.push(`/roadmap`)
    },
    onError: (err) => toast.error(err.message),
  })

  if (query.isLoading) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <p className="font-mono text-[12px] uppercase tracking-widest text-ink-soft">
          Yuklanmoqda…
        </p>
      </main>
    )
  }

  if (!query.data) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-16 text-center">
        <h1 className="font-display text-[28px] text-ink">Reja topilmadi</h1>
        <Link
          href="/roadmaps-public"
          className="mt-6 inline-block font-mono text-[11px] uppercase tracking-widest text-ink-soft hover:text-ink no-underline"
        >
          ← Ommaviy rejalar
        </Link>
      </main>
    )
  }

  const r = query.data
  const plan = r.planJson as Plan
  const days = plan.days ?? []
  const isOwner = meQuery.data?.id === r.authorId

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link
        href="/roadmaps-public"
        className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft hover:text-ink no-underline"
      >
        ← Ommaviy rejalar
      </Link>

      <header className="mt-6 mb-8">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] bg-yellow-soft text-orange px-2 py-0.5 rounded-pill">
            {r.durationDays} kun
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] bg-surface text-ink-soft px-2 py-0.5 rounded-pill">
            {r.dailyMinutes} daq/kun
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
            ⎘ {r.forkCount} qabul qilingan
          </span>
        </div>

        <h1 className="font-display text-[36px] leading-tight tracking-tight text-ink">
          {r.title}
        </h1>

        <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
          🎯 {r.goal}
        </p>

        {r.publicDescription ? (
          <p className="mt-4 text-[14px] text-ink-muted leading-relaxed">
            {r.publicDescription}
          </p>
        ) : null}
      </header>

      {/* Author */}
      <section className="mb-6 rounded-[var(--radius-sm)] border border-border bg-surface-card p-4">
        <Link
          href={`/u/${r.authorUsername}`}
          className="flex items-center gap-3 no-underline"
        >
          <Avatar
            size="sm"
            name={r.authorName ?? r.authorUsername ?? '?'}
            src={r.authorImage ?? undefined}
          />
          <div className="min-w-0 flex-1">
            <p className="font-display text-[14px] text-ink leading-tight">
              {r.authorName ?? r.authorUsername}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
              @{r.authorUsername}
            </p>
          </div>
        </Link>
      </section>

      {/* CTA */}
      <section className="mb-8 rounded-[var(--radius)] border border-orange bg-yellow-soft/30 p-6 text-center">
        {isOwner ? (
          <>
            <p className="font-display text-[18px] text-ink mb-3">
              Bu sizning rejangiz
            </p>
            <Link href="/roadmap">
              <Button size="md">Ochish →</Button>
            </Link>
          </>
        ) : (
          <>
            <p className="font-display text-[18px] text-ink mb-1">
              Bu rejani qabul qiling
            </p>
            <p className="text-[13px] text-ink-muted mb-4">
              Sizning aktiv yo'l xaritangizga aylanadi. Bugundan boshlanadi.
            </p>
            <Button
              size="md"
              onClick={() => forkMutation.mutate({ roadmapId: r.id })}
              disabled={forkMutation.isPending}
              loading={forkMutation.isPending}
            >
              {forkMutation.isPending ? 'Qabul qilinmoqda…' : 'Rejani qabul qilish →'}
            </Button>
          </>
        )}
      </section>

      {/* Plan preview */}
      <section>
        <h2 className="font-display text-[20px] text-ink mb-4">
          Reja kunlari
        </h2>
        {plan.overview ? (
          <p className="text-[14px] text-ink-muted leading-relaxed mb-5">
            {plan.overview}
          </p>
        ) : null}
        <ol className="space-y-2">
          {days.slice(0, 30).map((day) => (
            <li
              key={day.dayNumber}
              className="rounded-[var(--radius-sm)] border border-border bg-surface-card p-3"
            >
              <div className="flex items-baseline gap-3 mb-1">
                <span className="font-mono text-[11px] tabular-nums text-ink-soft tracking-[0.1em]">
                  {String(day.dayNumber).padStart(2, '0')}
                </span>
                <p className="font-display text-[14px] text-ink leading-tight">
                  {day.title}
                </p>
              </div>
              {day.tasks.length > 0 ? (
                <ul className="mt-2 ml-7 space-y-0.5">
                  {day.tasks.map((t, i) => (
                    <li
                      key={i}
                      className="text-[12px] text-ink-muted leading-relaxed"
                    >
                      • {t.description}
                      {t.minutes ? (
                        <span className="text-ink-soft ml-1">
                          ({t.minutes} daq)
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ol>
        {days.length > 30 ? (
          <p className="mt-4 text-center text-[12px] text-ink-soft">
            … va yana {days.length - 30} ta kun
          </p>
        ) : null}
      </section>
    </main>
  )
}
