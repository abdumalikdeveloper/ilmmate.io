'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { EmptyState } from '@/components/empty-state'

/**
 * /streak-buddies — list + create + join.
 *
 * Streak Buddy: 2-5 friends who keep a *mutual* streak. If anyone misses
 * a day, the entire group streak resets to 0. Strong social pressure.
 */
export default function StreakBuddiesPage() {
  const [mode, setMode] = useState<'list' | 'create' | 'join'>('list')

  const listQuery = trpc.streakBuddy.listMine.useQuery()
  const utils = trpc.useUtils()

  const items = listQuery.data ?? []

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          Streak musobaqasi
        </p>
        <h1 className="mt-1 font-display text-[36px] leading-tight tracking-tight text-ink">
          Birgalik <em className="italic text-green-mid">streak</em>
        </h1>
        <p className="mt-2 text-[14px] text-ink-muted max-w-prose">
          2-5 do'st bilan birga ketma-ketlik tuting. Bittangiz bir kun tushib
          ketsa, hammangizning streak'i nolga tushadi. Mas'uliyat — kuchli motivatsiya.
        </p>
      </header>

      {mode === 'list' ? (
        <div className="mb-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setMode('create')}
            className="text-left rounded-[var(--radius-sm)] border border-border bg-surface-card px-5 py-4 transition-all hover:border-ink-soft hover:-translate-y-0.5"
          >
            <p className="font-display text-[16px] text-ink leading-tight mb-1">
              + Yangi guruh
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
              Max 5 kishi
            </p>
          </button>
          <button
            type="button"
            onClick={() => setMode('join')}
            className="text-left rounded-[var(--radius-sm)] border border-border bg-surface-card px-5 py-4 transition-all hover:border-ink-soft hover:-translate-y-0.5"
          >
            <p className="font-display text-[16px] text-ink leading-tight mb-1">
              ⇲ Kod bilan qo'shilish
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
              Do'st sizni taklif qilsa
            </p>
          </button>
        </div>
      ) : mode === 'create' ? (
        <CreateForm
          onCancel={() => setMode('list')}
          onCreated={() => {
            setMode('list')
            utils.streakBuddy.listMine.invalidate()
          }}
        />
      ) : (
        <JoinForm
          onCancel={() => setMode('list')}
          onJoined={() => {
            setMode('list')
            utils.streakBuddy.listMine.invalidate()
          }}
        />
      )}

      {listQuery.isLoading ? (
        <div className="space-y-2">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-20 rounded-[var(--radius-sm)] ilmmate-skeleton"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon="🔥"
          title="Streak guruhida emassiz"
          description="Do'stlaringizni taklif qiling — birga streak tuting."
        />
      ) : (
        <div className="space-y-2">
          {items.map((g) => (
            <Link
              key={g.id}
              href={`/streak-buddies/${g.id}`}
              className="block rounded-[var(--radius-sm)] border border-border bg-surface-card p-4 no-underline transition-all hover:border-ink-soft"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[16px] text-ink leading-tight truncate">
                    {g.name}
                  </p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft tabular-nums">
                    {g.currentStreak} kun · max {g.longestStreak}
                    {g.ownerId === '' ? ' · egasiz' : ''}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-display text-[24px] text-orange tabular-nums leading-none">
                    🔥 {g.currentStreak}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] tabular-nums tracking-[0.15em] text-ink-soft">
                    {g.code}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  )
}

function CreateForm({
  onCancel,
  onCreated,
}: {
  onCancel: () => void
  onCreated: () => void
}) {
  const [name, setName] = useState('')

  const mutation = trpc.streakBuddy.create.useMutation({
    onSuccess: (res) => {
      toast.success(`Guruh yaratildi! Kod: ${res.code}`)
      onCreated()
    },
    onError: (err) => toast.error(err.message),
  })

  return (
    <section className="mb-7 rounded-[var(--radius)] border border-border bg-surface-card p-6">
      <div className="mb-4 flex items-baseline justify-between">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          Yangi guruh
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="text-ink-soft hover:text-ink text-[11px] font-mono uppercase tracking-[0.08em]"
        >
          yopish
        </button>
      </div>

      <label className="block mb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
        Guruh nomi
      </label>
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Masalan: Sinfdoshlar · Algebra"
        className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[14px] text-ink focus:outline-none focus:border-ink-soft mb-5"
      />

      <div className="flex gap-2">
        <Button
          size="md"
          onClick={() => {
            if (name.trim().length < 2) {
              toast.error("Nom kamida 2 ta belgi bo'lsin")
              return
            }
            mutation.mutate({ name: name.trim() })
          }}
          disabled={mutation.isPending || name.trim().length < 2}
          loading={mutation.isPending}
        >
          Yaratish
        </Button>
        <Button variant="ghost" size="md" onClick={onCancel}>
          Bekor qilish
        </Button>
      </div>
    </section>
  )
}

function JoinForm({
  onCancel,
  onJoined,
}: {
  onCancel: () => void
  onJoined: () => void
}) {
  const [code, setCode] = useState('')

  const mutation = trpc.streakBuddy.join.useMutation({
    onSuccess: (res) => {
      toast.success(
        res.alreadyMember
          ? "Bu guruhda allaqachon a'zosiz"
          : `"${res.name}" guruhiga qo'shildingiz`,
      )
      onJoined()
    },
    onError: (err) => toast.error(err.message),
  })

  return (
    <section className="mb-7 rounded-[var(--radius)] border border-border bg-surface-card p-6">
      <div className="mb-4 flex items-baseline justify-between">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          Kod bilan qo'shilish
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="text-ink-soft hover:text-ink text-[11px] font-mono uppercase tracking-[0.08em]"
        >
          yopish
        </button>
      </div>

      <label className="block mb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
        6 belgilik kod
      </label>
      <input
        type="text"
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 6))}
        placeholder="ABCDEF"
        maxLength={6}
        className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-3 text-[20px] text-ink font-mono tabular-nums tracking-[0.25em] text-center uppercase focus:outline-none focus:border-ink-soft mb-5"
      />

      <div className="flex gap-2">
        <Button
          size="md"
          onClick={() => {
            const clean = code.trim().toUpperCase()
            if (clean.length !== 6) {
              toast.error("Kod 6 ta belgidan iborat bo'lishi kerak")
              return
            }
            mutation.mutate({ code: clean })
          }}
          disabled={mutation.isPending || code.trim().length !== 6}
          loading={mutation.isPending}
        >
          Qo'shilish
        </Button>
        <Button variant="ghost" size="md" onClick={onCancel}>
          Bekor qilish
        </Button>
      </div>
    </section>
  )
}
