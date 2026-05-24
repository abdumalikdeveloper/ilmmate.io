'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Avatar, Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { ClassMaterials } from '@/components/class-materials'
import { ClassChat } from '@/components/class-chat'
import { ClassQuizzes } from '@/components/class-quizzes'

type ClassTab = 'leaderboard' | 'materials' | 'chat' | 'quizzes'

/**
 * /classes/[id] — class detail page.
 *
 * Shows:
 *   - Class header (name, code, member count, my role)
 *   - Leaderboard tabs (Weekly / All-time) restricted to members
 *   - Members list (collapsed by default — link to /members)
 *   - Owner controls: Copy code, Archive
 *   - Member controls: Leave
 */
export default function ClassDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const utils = trpc.useUtils()
  const [period, setPeriod] = useState<'weekly' | 'alltime'>('weekly')
  const [tab, setTab] = useState<ClassTab>('leaderboard')

  const detailQuery = trpc.class.get.useQuery({ classId: params.id })
  const leaderboardQuery = trpc.class.leaderboard.useQuery({
    classId: params.id,
    period,
  })

  const leaveMutation = trpc.class.leave.useMutation({
    onSuccess: () => {
      toast.success('Sinfdan chiqdingiz')
      utils.class.listMine.invalidate()
      router.push('/classes')
    },
    onError: (err) => toast.error(err.message),
  })

  const archiveMutation = trpc.class.archive.useMutation({
    onSuccess: () => {
      toast.success('Sinf arxivlandi')
      utils.class.listMine.invalidate()
      router.push('/classes')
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
        <h1 className="font-display text-[28px] text-ink">Sinf topilmadi</h1>
        <Link
          href="/classes"
          className="mt-6 inline-block font-mono text-[11px] uppercase tracking-widest text-ink-soft hover:text-ink no-underline"
        >
          ← Sinflar
        </Link>
      </main>
    )
  }

  const cls = detailQuery.data
  const isOwner = cls.myRole === 'owner'
  const ranking = leaderboardQuery.data ?? []

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(cls.code)
      toast.success(`Kod nusxalandi: ${cls.code}`)
    } catch {
      toast.error('Nusxalab bo\'lmadi')
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link
        href="/classes"
        className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft hover:text-ink no-underline"
      >
        ← Sinflar
      </Link>

      <header className="mt-6 mb-8">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
              {cls.subject ?? 'Sinf'}
            </p>
            <h1 className="mt-1 font-display text-[32px] leading-tight tracking-tight text-ink">
              {cls.name}
            </h1>
            <p className="mt-2 font-mono text-[11px] text-ink-soft">
              {cls.memberCount} ta a'zo · {isOwner ? "Siz egasisiz" : "A'zo"}
            </p>
          </div>
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleCopyCode}
              className="rounded-pill border border-border bg-cream px-3 py-2 font-mono text-[14px] tabular-nums tracking-[0.2em] text-ink hover:border-ink-soft transition-colors"
              title="Kodni nusxalash"
            >
              {cls.code}
            </button>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-border">
        {([
          ['leaderboard', 'Reyting'],
          ['materials', 'Materiallar'],
          ['chat', 'Chat'],
          ['quizzes', 'Testlar'],
        ] as [ClassTab, string][]).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={[
              'shrink-0 border-b-2 px-4 py-2.5 text-[13px] font-medium transition-colors',
              tab === key
                ? 'border-green-mid text-ink'
                : 'border-transparent text-ink-soft hover:text-ink',
            ].join(' ')}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Materials tab */}
      {tab === 'materials' ? (
        <div className="mb-8">
          <ClassMaterials classId={params.id} isOwner={isOwner} />
        </div>
      ) : null}

      {/* Chat tab */}
      {tab === 'chat' ? (
        <div className="mb-8">
          <ClassChat classId={params.id} />
        </div>
      ) : null}

      {/* Quizzes tab */}
      {tab === 'quizzes' ? (
        <div className="mb-8">
          <ClassQuizzes classId={params.id} isOwner={isOwner} />
        </div>
      ) : null}

      {/* Leaderboard */}
      {tab === 'leaderboard' ? (
      <section className="mb-8">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-display text-[20px] text-ink">
            Reyting
          </h2>
          <div className="inline-flex rounded-pill border border-border bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setPeriod('weekly')}
              className={[
                'px-3 py-1 text-[11px] font-medium rounded-pill transition-colors',
                period === 'weekly'
                  ? 'bg-cream text-ink shadow-[0_1px_2px_rgba(26,26,15,0.05)]'
                  : 'text-ink-muted hover:text-ink',
              ].join(' ')}
            >
              Hafta
            </button>
            <button
              type="button"
              onClick={() => setPeriod('alltime')}
              className={[
                'px-3 py-1 text-[11px] font-medium rounded-pill transition-colors',
                period === 'alltime'
                  ? 'bg-cream text-ink shadow-[0_1px_2px_rgba(26,26,15,0.05)]'
                  : 'text-ink-muted hover:text-ink',
              ].join(' ')}
            >
              Hamma vaqt
            </button>
          </div>
        </div>

        {leaderboardQuery.isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-14 rounded-[var(--radius-sm)] ilmmate-skeleton"
              />
            ))}
          </div>
        ) : ranking.length === 0 ? (
          <p className="text-[13px] text-ink-soft text-center py-6">
            Hozircha hech kim Nur to'plamagan.
          </p>
        ) : (
          <ol className="space-y-1.5">
            {ranking.map((row, i) => (
              <LeaderboardRow
                key={row.userId}
                rank={i + 1}
                row={row}
              />
            ))}
          </ol>
        )}
      </section>
      ) : null}

      {/* Actions */}
      <section className="border-t border-border pt-6 flex flex-wrap gap-2">
        {isOwner ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (
                confirm(
                  'Sinfni arxivlashga ishonchingiz komilmi? A\'zolar endi qo\'sha olmaydi.',
                )
              ) {
                archiveMutation.mutate({ classId: cls.id })
              }
            }}
            loading={archiveMutation.isPending}
          >
            Sinfni arxivlash
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (confirm('Sinfdan chiqishni tasdiqlaysizmi?')) {
                leaveMutation.mutate({ classId: cls.id })
              }
            }}
            loading={leaveMutation.isPending}
          >
            Sinfdan chiqish
          </Button>
        )}
      </section>
    </main>
  )
}

function LeaderboardRow({
  rank,
  row,
}: {
  rank: number
  row: {
    userId: string
    username: string | null
    name: string | null
    image: string | null
    nur: number
  }
}) {
  const display = row.name ?? row.username ?? 'noma\'lum'
  const isTop3 = rank <= 3

  return (
    <li>
      <Link
        href={row.username ? `/u/${row.username}` : '#'}
        className="flex items-center gap-3 rounded-[var(--radius-sm)] border border-border bg-surface-card px-4 py-3 no-underline transition-colors hover:border-ink-soft"
      >
        <span
          className={[
            'shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-full font-mono text-[12px] tabular-nums',
            isTop3
              ? rank === 1
                ? 'bg-orange text-cream'
                : rank === 2
                  ? 'bg-yellow-soft text-orange border border-orange'
                  : 'bg-surface text-ink border border-border-strong'
              : 'bg-surface text-ink-soft',
          ].join(' ')}
        >
          {rank}
        </span>
        <Avatar size="xs" name={display} src={row.image ?? undefined} />
        <div className="min-w-0 flex-1">
          <p className="font-display text-[14px] text-ink leading-tight truncate">
            {display}
          </p>
          {row.username ? (
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
              @{row.username}
            </p>
          ) : null}
        </div>
        <p className="shrink-0 font-display text-[16px] tabular-nums text-ink">
          {row.nur} <span className="text-ink-soft text-[12px]">N</span>
        </p>
      </Link>
    </li>
  )
}
