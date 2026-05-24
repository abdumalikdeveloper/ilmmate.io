'use client'

import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Avatar, Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

export default function StreakBuddyDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const utils = trpc.useUtils()

  const detailQuery = trpc.streakBuddy.get.useQuery({ groupId: params.id })

  const leaveMutation = trpc.streakBuddy.leave.useMutation({
    onSuccess: () => {
      toast.success('Guruhdan chiqdingiz')
      utils.streakBuddy.listMine.invalidate()
      router.push('/streak-buddies')
    },
    onError: (err) => toast.error(err.message),
  })

  const archiveMutation = trpc.streakBuddy.archive.useMutation({
    onSuccess: () => {
      toast.success('Guruh arxivlandi')
      utils.streakBuddy.listMine.invalidate()
      router.push('/streak-buddies')
    },
    onError: (err) => toast.error(err.message),
  })

  if (detailQuery.isLoading) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-10">
        <p className="font-mono text-[12px] uppercase tracking-widest text-ink-soft">
          Yuklanmoqda…
        </p>
      </main>
    )
  }

  if (!detailQuery.data) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-16 text-center">
        <h1 className="font-display text-[28px] text-ink">Guruh topilmadi</h1>
        <Link
          href="/streak-buddies"
          className="mt-6 inline-block font-mono text-[11px] uppercase tracking-widest text-ink-soft hover:text-ink no-underline"
        >
          ← Guruhlar
        </Link>
      </main>
    )
  }

  const g = detailQuery.data
  const isOwner = g.myRole === 'owner'

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(g.code)
      toast.success(`Kod nusxalandi: ${g.code}`)
    } catch {
      toast.error("Nusxalab bo'lmadi")
    }
  }

  // How many members are active today
  const activeToday = g.members.filter((m) => m.activeToday).length
  const allActive = activeToday === g.members.length

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <Link
        href="/streak-buddies"
        className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft hover:text-ink no-underline"
      >
        ← Guruhlar
      </Link>

      <header className="mt-6 mb-8">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
              Streak guruhi
            </p>
            <h1 className="mt-1 font-display text-[32px] leading-tight tracking-tight text-ink">
              {g.name}
            </h1>
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="shrink-0 rounded-pill border border-border bg-cream px-3 py-2 font-mono text-[14px] tabular-nums tracking-[0.2em] text-ink hover:border-ink-soft transition-colors"
          >
            {g.code}
          </button>
        </div>
      </header>

      {/* Streak hero */}
      <section className="mb-8 rounded-[var(--radius)] border border-orange bg-yellow-soft/40 p-8 text-center">
        <p className="font-display text-[80px] leading-none tabular-nums text-orange">
          🔥 {g.currentStreak}
        </p>
        <p className="mt-2 text-[14px] text-ink">
          {g.currentStreak === 0
            ? "Streak hali boshlanmagan"
            : g.currentStreak === 1
              ? "1 kun ketma-ket"
              : `${g.currentStreak} kun ketma-ket`}
        </p>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
          Eng yaxshi: {g.longestStreak} kun
        </p>

        {/* Today status */}
        <div className="mt-5 inline-flex items-center gap-2 rounded-pill bg-cream border border-border px-3 py-1.5">
          <span
            className={[
              'inline-block w-1.5 h-1.5 rounded-full',
              allActive ? 'bg-green-mid' : 'bg-orange',
            ].join(' ')}
          />
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink">
            Bugun {activeToday}/{g.members.length} faol
          </span>
        </div>
      </section>

      {/* Members */}
      <section className="mb-8">
        <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          A'zolar ({g.members.length})
        </p>
        <div className="space-y-2">
          {g.members.map((m) => (
            <Link
              key={m.userId}
              href={m.username ? `/u/${m.username}` : '#'}
              className="flex items-center gap-3 rounded-[var(--radius-sm)] border border-border bg-surface-card px-4 py-3 no-underline transition-colors hover:border-ink-soft"
            >
              <Avatar
                size="sm"
                name={m.name ?? m.username ?? '?'}
                src={m.image ?? undefined}
              />
              <div className="min-w-0 flex-1">
                <p className="font-display text-[14px] text-ink leading-tight">
                  {m.name ?? m.username}
                </p>
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft tabular-nums">
                  🔥 {m.currentStreak} kun · @{m.username}
                </p>
              </div>
              {m.activeToday ? (
                <span className="shrink-0 rounded-pill bg-green-light border border-green-mid px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-green-dark">
                  ✓ bugun
                </span>
              ) : (
                <span className="shrink-0 rounded-pill bg-yellow-soft border border-orange px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-orange">
                  ⏳ kutilmoqda
                </span>
              )}
            </Link>
          ))}
        </div>

        {!allActive && g.members.length > 1 ? (
          <p className="mt-3 text-[12px] text-ink-muted text-center">
            ⚠️ Bugun barchasi faol bo'lmasa, streak nolga tushadi
          </p>
        ) : null}
      </section>

      {/* Actions */}
      <section className="border-t border-border pt-6 flex flex-wrap gap-2">
        {isOwner ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (confirm("Guruhni arxivlashni tasdiqlaysizmi?")) {
                archiveMutation.mutate({ groupId: g.id })
              }
            }}
            loading={archiveMutation.isPending}
          >
            Guruhni arxivlash
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (confirm("Guruhdan chiqishni tasdiqlaysizmi?")) {
                leaveMutation.mutate({ groupId: g.id })
              }
            }}
            loading={leaveMutation.isPending}
          >
            Guruhdan chiqish
          </Button>
        )}
      </section>
    </main>
  )
}
