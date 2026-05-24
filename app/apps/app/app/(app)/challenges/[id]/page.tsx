'use client'

import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Avatar, Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

export default function ChallengeDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const utils = trpc.useUtils()

  const detailQuery = trpc.challenge.get.useQuery(
    { challengeId: params.id },
    { refetchInterval: 30_000 }, // Refresh ranking every 30s
  )
  const meQuery = trpc.user.me.useQuery(undefined, { staleTime: Infinity })

  const startMutation = trpc.challenge.start.useMutation({
    onSuccess: () => {
      toast.success("Musobaqa boshlandi!")
      utils.challenge.get.invalidate({ challengeId: params.id })
    },
    onError: (err) => toast.error(err.message),
  })

  const cancelMutation = trpc.challenge.cancel.useMutation({
    onSuccess: () => {
      toast.success("Musobaqa bekor qilindi")
      utils.challenge.listMine.invalidate()
      router.push('/challenges')
    },
    onError: (err) => toast.error(err.message),
  })

  const leaveMutation = trpc.challenge.leave.useMutation({
    onSuccess: () => {
      toast.success("Musobaqadan chiqdingiz")
      utils.challenge.listMine.invalidate()
      router.push('/challenges')
    },
    onError: (err) => toast.error(err.message),
  })

  if (detailQuery.isLoading) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <p className="font-mono text-[12px] uppercase tracking-widest text-ink-soft">
          Yuklanmoqda…
        </p>
      </main>
    )
  }

  if (!detailQuery.data) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-16 text-center">
        <h1 className="font-display text-[28px] text-ink">Musobaqa topilmadi</h1>
        <Link
          href="/challenges"
          className="mt-6 inline-block font-mono text-[11px] uppercase tracking-widest text-ink-soft hover:text-ink no-underline"
        >
          ← Musobaqalar
        </Link>
      </main>
    )
  }

  const c = detailQuery.data
  const isOwner = c.myRole === 'owner'
  const myId = meQuery.data?.id
  const iWon = c.status === 'finished' && c.winnerId === myId

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(c.code)
      toast.success(`Kod nusxalandi: ${c.code}`)
    } catch {
      toast.error("Nusxalab bo'lmadi")
    }
  }

  const statusInfo = {
    pending: { label: 'Kutilmoqda', sub: 'Egasi boshlashini kuting' },
    active: { label: 'Faol', sub: c.endsAt ? `${timeLeft(c.endsAt)} qoldi` : '' },
    finished: { label: 'Tugagan', sub: '' },
    cancelled: { label: 'Bekor qilingan', sub: '' },
  }[c.status] ?? { label: c.status, sub: '' }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link
        href="/challenges"
        className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft hover:text-ink no-underline"
      >
        ← Musobaqalar
      </Link>

      <header className="mt-6 mb-8">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
              {statusInfo.label}
              {statusInfo.sub ? ` · ${statusInfo.sub}` : ''}
            </p>
            <h1 className="mt-1 font-display text-[32px] leading-tight tracking-tight text-ink">
              {c.name}
            </h1>
            <p className="mt-2 text-[13px] text-ink-muted">
              {c.ranking.length} ta a'zo · {c.durationDays} kun · g'olibga{' '}
              <strong className="text-ink">{c.bonusNur} Nur</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="shrink-0 rounded-pill border border-border bg-cream px-3 py-2 font-mono text-[14px] tabular-nums tracking-[0.2em] text-ink hover:border-ink-soft transition-colors"
          >
            {c.code}
          </button>
        </div>
      </header>

      {/* Winner banner */}
      {c.status === 'finished' && c.winnerId ? (
        <section
          className={[
            'mb-8 rounded-[var(--radius)] border p-6 text-center',
            iWon
              ? 'border-orange bg-yellow-soft/40'
              : 'border-border bg-surface-card',
          ].join(' ')}
        >
          <p className="font-display text-[60px] leading-none">
            {iWon ? '🏆' : '🎉'}
          </p>
          <p className="mt-2 font-display text-[20px] text-ink">
            {iWon ? "G'olib siz!" : "G'olib aniqlandi"}
          </p>
          {c.ranking[0] ? (
            <p className="mt-1 text-[14px] text-ink-muted">
              @{c.ranking[0].username} · {c.ranking[0].total} Nur
            </p>
          ) : null}
        </section>
      ) : null}

      {/* Owner start button */}
      {isOwner && c.status === 'pending' ? (
        <section className="mb-8 rounded-[var(--radius)] border border-border bg-surface-card p-5 text-center">
          <p className="font-display text-[16px] text-ink mb-1">
            Hozir boshlashga tayyormisiz?
          </p>
          <p className="text-[13px] text-ink-muted mb-4">
            Boshlangach yangi a'zolar qo'shila olmaydi. {c.durationDays} kun
            davom etadi.
          </p>
          <Button
            size="md"
            onClick={() =>
              startMutation.mutate({ challengeId: c.id })
            }
            disabled={startMutation.isPending || c.ranking.length < 2}
            loading={startMutation.isPending}
          >
            {c.ranking.length < 2
              ? "Kamida 2 kishi kerak"
              : 'Musobaqani boshlash'}
          </Button>
        </section>
      ) : null}

      {/* Ranking */}
      <section className="mb-8">
        <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          {c.status === 'pending'
            ? "A'zolar"
            : c.status === 'active'
              ? 'Joriy reyting'
              : 'Yakuniy natijalar'}
        </p>
        <ol className="space-y-2">
          {c.ranking.map((row, i) => (
            <RankingRow
              key={row.userId}
              rank={i + 1}
              row={row}
              isWinner={
                c.status === 'finished' && row.userId === c.winnerId
              }
              isMe={row.userId === myId}
              showNur={c.status !== 'pending'}
            />
          ))}
        </ol>
      </section>

      {/* Actions */}
      <section className="border-t border-border pt-6 flex flex-wrap gap-2">
        {isOwner && c.status === 'pending' ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (confirm('Musobaqani bekor qilasizmi?')) {
                cancelMutation.mutate({ challengeId: c.id })
              }
            }}
            loading={cancelMutation.isPending}
          >
            Bekor qilish
          </Button>
        ) : !isOwner && c.status === 'pending' ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (confirm('Musobaqadan chiqasizmi?')) {
                leaveMutation.mutate({ challengeId: c.id })
              }
            }}
            loading={leaveMutation.isPending}
          >
            Chiqish
          </Button>
        ) : null}
      </section>
    </main>
  )
}

function RankingRow({
  rank,
  row,
  isWinner,
  isMe,
  showNur,
}: {
  rank: number
  row: {
    userId: string
    username: string | null
    name: string | null
    image: string | null
    total: number
  }
  isWinner: boolean
  isMe: boolean
  showNur: boolean
}) {
  const display = row.name ?? row.username ?? "noma'lum"
  const isPodium = showNur && rank <= 3

  return (
    <li>
      <Link
        href={row.username ? `/u/${row.username}` : '#'}
        className={[
          'flex items-center gap-3 rounded-[var(--radius-sm)] px-4 py-3 border no-underline transition-colors',
          isWinner
            ? 'border-orange bg-yellow-soft/40'
            : isMe
              ? 'border-orange bg-yellow-soft/20'
              : 'border-border bg-surface-card hover:border-ink-soft',
        ].join(' ')}
      >
        <span
          className={[
            'shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-full font-mono text-[12px] tabular-nums',
            isPodium
              ? rank === 1
                ? 'bg-orange text-cream'
                : rank === 2
                  ? 'bg-yellow-soft text-orange border border-orange'
                  : 'bg-surface text-ink border border-border-strong'
              : 'bg-surface text-ink-soft',
          ].join(' ')}
        >
          {showNur && rank <= 3 ? ['🥇', '🥈', '🥉'][rank - 1] : rank}
        </span>
        <Avatar size="xs" name={display} src={row.image ?? undefined} />
        <div className="min-w-0 flex-1">
          <p className="font-display text-[14px] text-ink leading-tight truncate">
            {display}
            {isMe ? (
              <span className="ml-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-orange">
                · siz
              </span>
            ) : null}
            {isWinner ? (
              <span className="ml-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-orange">
                · G'olib
              </span>
            ) : null}
          </p>
          {row.username ? (
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
              @{row.username}
            </p>
          ) : null}
        </div>
        {showNur ? (
          <p className="shrink-0 font-display text-[18px] tabular-nums text-ink">
            {row.total}{' '}
            <span className="text-ink-soft text-[12px]">N</span>
          </p>
        ) : null}
      </Link>
    </li>
  )
}

function timeLeft(endsAt: Date | string): string {
  const d = typeof endsAt === 'string' ? new Date(endsAt) : endsAt
  const diff = d.getTime() - Date.now()
  if (diff <= 0) return 'tugagan'
  const days = Math.floor(diff / 86_400_000)
  const hours = Math.floor((diff % 86_400_000) / 3_600_000)
  if (days >= 1) return `${days} kun`
  return `${hours} soat`
}
