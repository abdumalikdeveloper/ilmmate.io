'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { EmptyState } from '@/components/empty-state'

/**
 * /challenges — list of my challenges + create + join forms.
 *
 * 3-6 do'st bilan haftalik Nur musobaqasi.
 */
export default function ChallengesPage() {
  const [mode, setMode] = useState<'list' | 'create' | 'join'>('list')

  const listQuery = trpc.challenge.listMine.useQuery()
  const utils = trpc.useUtils()

  const items = listQuery.data ?? []
  const active = items.filter((c) => c.status === 'active' || c.status === 'pending')
  const past = items.filter((c) => c.status === 'finished' || c.status === 'cancelled')

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          Musobaqalar
        </p>
        <h1 className="mt-1 font-display text-[36px] leading-tight tracking-tight text-ink">
          Haftalik <em className="italic text-green-mid">musobaqalar</em>
        </h1>
        <p className="mt-2 text-[14px] text-ink-muted max-w-prose">
          2-6 do'st bilan birga haftada kim ko'p Nur to'plashga harakat qiladi.
          G'olibga bonus Nur.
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
              + Yangi musobaqa
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
              Egasi sifatida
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
              Taklif olganmisiz?
            </p>
          </button>
        </div>
      ) : mode === 'create' ? (
        <CreateForm
          onCancel={() => setMode('list')}
          onCreated={() => {
            setMode('list')
            utils.challenge.listMine.invalidate()
          }}
        />
      ) : (
        <JoinForm
          onCancel={() => setMode('list')}
          onJoined={() => {
            setMode('list')
            utils.challenge.listMine.invalidate()
          }}
        />
      )}

      {/* Active + pending */}
      {active.length > 0 ? (
        <section className="mb-8">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
            Faol
          </p>
          <div className="space-y-2">
            {active.map((c) => (
              <ChallengeRow key={c.id} c={c} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Past */}
      {past.length > 0 ? (
        <section className="mb-8">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
            O'tgan
          </p>
          <div className="space-y-2 opacity-70">
            {past.map((c) => (
              <ChallengeRow key={c.id} c={c} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Empty state */}
      {!listQuery.isLoading && items.length === 0 ? (
        <EmptyState
          icon="🏆"
          title="Musobaqada emassiz"
          description="Yangi musobaqa yarating yoki kod bilan qo'shiling."
        />
      ) : null}
    </main>
  )
}

function ChallengeRow({
  c,
}: {
  c: {
    id: string
    code: string
    name: string
    status: string
    startedAt: Date | string | null
    endsAt: Date | string | null
    bonusNur: number
  }
}) {
  const statusLabel = {
    pending: { text: 'Kutilmoqda', color: 'text-ink-soft' },
    active: { text: 'Faol', color: 'text-green-dark' },
    finished: { text: 'Tugagan', color: 'text-ink-soft' },
    cancelled: { text: 'Bekor qilingan', color: 'text-ink-soft' },
  }[c.status] ?? { text: c.status, color: 'text-ink-soft' }

  return (
    <Link
      href={`/challenges/${c.id}`}
      className="block rounded-[var(--radius-sm)] border border-border bg-surface-card p-4 no-underline transition-colors hover:border-ink-soft"
    >
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-display text-[16px] text-ink leading-tight truncate">
            {c.name}
          </p>
          <p
            className={[
              'mt-1 font-mono text-[10px] uppercase tracking-[0.08em]',
              statusLabel.color,
            ].join(' ')}
          >
            {statusLabel.text} · bonus {c.bonusNur} Nur
            {c.endsAt && c.status === 'active'
              ? ` · ${timeLeft(c.endsAt)}`
              : ''}
          </p>
        </div>
        <span className="shrink-0 font-mono text-[11px] text-ink-soft tabular-nums tracking-[0.15em]">
          {c.code}
        </span>
      </div>
    </Link>
  )
}

function timeLeft(endsAt: Date | string): string {
  const d = typeof endsAt === 'string' ? new Date(endsAt) : endsAt
  const diff = d.getTime() - Date.now()
  if (diff <= 0) return 'tugagan'
  const days = Math.floor(diff / 86_400_000)
  const hours = Math.floor((diff % 86_400_000) / 3_600_000)
  if (days >= 1) return `${days} kun qoldi`
  return `${hours} soat qoldi`
}

// ─── Create form ──────────────────────────────────────────

function CreateForm({
  onCancel,
  onCreated,
}: {
  onCancel: () => void
  onCreated: () => void
}) {
  const [name, setName] = useState('')
  const [durationDays, setDurationDays] = useState(7)
  const [bonusNur, setBonusNur] = useState(100)

  const mutation = trpc.challenge.create.useMutation({
    onSuccess: (res) => {
      toast.success(`Musobaqa yaratildi! Kod: ${res.code}`)
      onCreated()
    },
    onError: (err) => toast.error(err.message),
  })

  return (
    <section className="mb-7 rounded-[var(--radius)] border border-border bg-surface-card p-6">
      <div className="mb-4 flex items-baseline justify-between">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          Yangi musobaqa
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
        Nom
      </label>
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Masalan: Sinfdoshlar · 1-hafta"
        className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[14px] text-ink focus:outline-none focus:border-ink-soft mb-4"
      />

      <div className="grid grid-cols-2 gap-3 mb-5">
        <div>
          <label className="block mb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
            Davomiylik (kun)
          </label>
          <input
            type="number"
            min={1}
            max={30}
            value={durationDays}
            onChange={(e) => setDurationDays(Number(e.target.value) || 7)}
            className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[14px] text-ink focus:outline-none focus:border-ink-soft"
          />
        </div>
        <div>
          <label className="block mb-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
            G'olib bonusi (Nur)
          </label>
          <input
            type="number"
            min={50}
            max={500}
            step={50}
            value={bonusNur}
            onChange={(e) => setBonusNur(Number(e.target.value) || 100)}
            className="w-full rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[14px] text-ink focus:outline-none focus:border-ink-soft"
          />
        </div>
      </div>

      <div className="flex gap-2">
        <Button
          size="md"
          onClick={() => {
            if (name.trim().length < 2) {
              toast.error("Nom kamida 2 ta belgi bo'lsin")
              return
            }
            mutation.mutate({
              name: name.trim(),
              durationDays,
              bonusNur,
            })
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

  const mutation = trpc.challenge.join.useMutation({
    onSuccess: (res) => {
      toast.success(
        res.alreadyMember
          ? "Allaqachon a'zosiz"
          : `"${res.name}" musobaqasiga qo'shildingiz`,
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
