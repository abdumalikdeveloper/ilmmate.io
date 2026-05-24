'use client'

import Link from 'next/link'
import { Avatar } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { EmptyState } from '@/components/empty-state'

/**
 * Activity feed — chronological view of what people you follow are doing.
 *
 * Renders different card types based on event kind:
 *   level_up         — "X yangi darajaga erishdi: Shu'la"
 *   badge_unlock     — "X yangi yutuq qo'lga kiritdi: Kitobxon"
 *   material_publish — "X yangi material ulashdi: Algebra"
 *   streak_milestone — "X 30 kun ketma-ket o'rganmoqda"
 *   roadmap_complete — "X 'Algebra DTM' rejasini yakunladi"
 */
export default function FeedPage() {
  const query = trpc.follow.getFeed.useQuery({ limit: 50 })

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          Faollik
        </p>
        <h1 className="mt-1 font-display text-[36px] leading-tight tracking-tight text-ink">
          Kuzatadiganlaringiz <em className="italic text-green-mid">harakatda</em>
        </h1>
        <p className="mt-2 text-[14px] text-ink-muted">
          {query.data
            ? `${query.data.followingCount} ta odam kuzatasiz · so'nggi 50 harakat`
            : 'Yuklanmoqda...'}
        </p>
      </header>

      {/* Live: who I follow is currently studying */}
      <NowStudyingStrip />

      {query.isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 rounded-[var(--radius-sm)] ilmmate-skeleton"
            />
          ))}
        </div>
      ) : !query.data || query.data.followingCount === 0 ? (
        <EmptyState
          icon="◉"
          title="Hech kimni kuzatmayapsiz"
          description="Boshqa o'quvchilarni kuzating va ularning yutuqlarini bu yerda ko'ring."
          action={{ label: 'Reytingni ko\'rish', href: '/leaderboard' }}
        />
      ) : query.data.events.length === 0 ? (
        <EmptyState
          variant="plain"
          icon="∅"
          title="Yangiliklar yo'q"
          description="Kuzatadigan odamlaringiz hozircha hech narsa qilmagan."
        />
      ) : (
        <div className="space-y-3">
          {query.data.events.map((event) => (
            <FeedItem key={event.id} event={event} />
          ))}
        </div>
      )}
    </main>
  )
}

function FeedItem({
  event,
}: {
  event: {
    id: string
    userId: string
    kind: string
    payload: Record<string, unknown>
    createdAt: Date | string
    username: string | null
    name: string | null
    image: string | null
  }
}) {
  const username = event.username ?? 'noma\'lum'
  const name = event.name ?? username
  const payload = event.payload as Record<string, any>

  let icon = '◉'
  let body: React.ReactNode = null

  switch (event.kind) {
    case 'level_up':
      icon = '✦'
      body = (
        <>
          yangi darajaga erishdi:{' '}
          <strong className="text-ink font-medium" style={{ color: payload.color as string }}>
            {payload.level}
          </strong>
        </>
      )
      break
    case 'badge_unlock':
      icon = payload.icon as string ?? '◉'
      body = (
        <>
          yangi yutuq qo'lga kiritdi:{' '}
          <strong className="text-ink font-medium">{payload.name}</strong>
        </>
      )
      break
    case 'material_publish':
      icon = '📚'
      body = (
        <>
          yangi material ulashdi.{' '}
          {payload.documentId ? (
            <Link
              href={`/explore/${payload.documentId}`}
              className="text-green-mid hover:underline"
            >
              Ko'rish →
            </Link>
          ) : null}
        </>
      )
      break
    case 'streak_milestone':
      icon = '🔥'
      body = (
        <>
          <strong className="text-ink font-medium">{payload.days} kun</strong>{' '}
          ketma-ket o'rganmoqda
        </>
      )
      break
    case 'roadmap_complete':
      icon = '◎'
      body = (
        <>
          yo'l xaritasini yakunladi:{' '}
          <strong className="text-ink font-medium">{payload.title}</strong>
          {' '}
          <span className="text-ink-soft">({payload.durationDays} kun)</span>
        </>
      )
      break
    default:
      body = <>nimadir qildi</>
  }

  return (
    <article className="rounded-[var(--radius-sm)] border border-border bg-surface-card p-4">
      <div className="flex gap-3">
        <Link href={`/u/${username}`} className="shrink-0 no-underline">
          <Avatar size="sm" name={name} src={event.image ?? undefined} />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] leading-relaxed">
            <Link
              href={`/u/${username}`}
              className="font-display text-ink hover:underline no-underline"
            >
              {name}
            </Link>
            <span className="text-ink-muted"> {body}</span>
          </p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
            {formatRelativeTime(event.createdAt)}
          </p>
        </div>
        <span className="text-[20px] leading-none shrink-0" aria-hidden>
          {icon}
        </span>
      </div>
    </article>
  )
}

function formatRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000)
  if (seconds < 60) return 'hozir'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} daq oldin`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} soat oldin`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} kun oldin`
  return d.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short' })
}

// ─── Now studying strip ───
function NowStudyingStrip() {
  const query = trpc.status.listActiveFollowing.useQuery(undefined, {
    refetchInterval: 60_000,
  })

  if (!query.data || query.data.length === 0) return null

  return (
    <section className="mb-6 rounded-[var(--radius-sm)] border border-green-mid bg-green-light/15 p-4">
      <div className="flex items-center gap-2 mb-3">
        <span
          className="inline-block w-1.5 h-1.5 rounded-full bg-green-mid"
          style={{ animation: 'pulse 2s ease-in-out infinite' }}
        />
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-green-dark">
          Hozir o'rganmoqda ({query.data.length})
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {query.data.map((s) => (
          <Link
            key={s.userId}
            href={`/u/${s.username}`}
            className="inline-flex items-center gap-2 rounded-pill border border-border bg-cream px-2.5 py-1 no-underline hover:border-ink-soft transition-colors"
          >
            <Avatar
              size="xs"
              name={s.name ?? s.username ?? '?'}
              src={s.image ?? undefined}
            />
            <span className="font-display text-[12px] text-ink">
              @{s.username}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-green-dark">
              {activityLabelFeed(s.activity)}
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}

function activityLabelFeed(activity: string): string {
  switch (activity) {
    case 'pomodoro': return '🍅 Pomodoro'
    case 'review': return '✦ Takror'
    case 'quiz': return '◉ Test'
    case 'reading': return "📖 O'qish"
    default: return activity
  }
}
