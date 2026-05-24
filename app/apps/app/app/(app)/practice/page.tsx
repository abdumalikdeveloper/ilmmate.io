'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { EmptyState } from '@/components/empty-state'

/**
 * Quick Practice — 5-minute warmup with 10 random cards.
 *
 * Doesn't affect SM-2 scheduling, doesn't award Nur. Pure practice.
 * Simple "tap to flip → next" loop.
 */
export default function PracticePage() {
  const [count, setCount] = useState(10)
  const [started, setStarted] = useState(false)
  const query = trpc.review.quickPractice.useQuery(
    { count },
    { enabled: started, refetchOnMount: 'always' },
  )

  const [currentIdx, setCurrentIdx] = useState(0)
  const [showBack, setShowBack] = useState(false)
  const [done, setDone] = useState(false)

  // Reset when new cards arrive
  useEffect(() => {
    if (query.data) {
      setCurrentIdx(0)
      setShowBack(false)
      setDone(false)
    }
  }, [query.data])

  // ─── Pre-start screen ───
  if (!started) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-12">
        <header className="mb-10 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
            Tezkor mashq
          </p>
          <h1 className="mt-2 font-display text-[44px] leading-none tracking-tight text-ink">
            5 daqiqalik <em className="italic text-green-mid">sinov</em>
          </h1>
          <p className="mt-4 text-[14px] text-ink-muted max-w-md mx-auto">
            Tasodifiy kartalar bilan tezkor mashq. SM-2 jadvaliga ta'sir
            qilmaydi, bu shunchaki o'zingizni sinab ko'rish uchun.
          </p>
        </header>

        <div className="rounded-[var(--radius)] border border-border bg-surface-card p-7">
          <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft mb-3">
            Nechta karta
          </label>
          <div className="flex flex-wrap gap-2 mb-7">
            {[5, 10, 15, 20].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setCount(n)}
                className={[
                  'rounded-pill px-4 py-2 text-[13px] font-medium transition-colors',
                  count === n
                    ? 'bg-ink text-cream'
                    : 'bg-cream text-ink-muted border border-border hover:border-ink-soft',
                ].join(' ')}
              >
                {n}
              </button>
            ))}
          </div>

          <Button size="md" onClick={() => setStarted(true)}>
            Boshlash →
          </Button>
        </div>

        <p className="mt-6 text-center font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
          Bu mashq Nur bermaydi va SM-2 jadvalini o'zgartirmaydi
        </p>
      </main>
    )
  }

  // ─── Loading ───
  if (query.isLoading) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-12 text-center">
        <p className="font-mono text-[12px] uppercase tracking-widest text-ink-soft">
          Kartalar tanlanmoqda…
        </p>
      </main>
    )
  }

  const cards = query.data ?? []
  if (cards.length === 0) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-12">
        <EmptyState
          icon="∅"
          title="Kartalar yo'q"
          description="Avval material yuklab, undan flashkartalar yarating."
          action={{ label: 'Material yuklash', href: '/materials' }}
        />
      </main>
    )
  }

  // ─── Done screen ───
  if (done) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-12 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          Mashq yakunlandi
        </p>
        <h1 className="mt-3 font-display text-[44px] leading-none tracking-tight text-ink">
          {cards.length} ta karta <em className="italic text-green-mid">ko'rib chiqildi</em>
        </h1>
        <p className="mt-5 text-[14px] text-ink-muted">
          Yana mashq qilmoqchimisiz?
        </p>
        <div className="mt-8 flex gap-3 justify-center flex-wrap">
          <Button
            size="md"
            onClick={() => {
              setStarted(false)
              setDone(false)
            }}
          >
            Yana boshlash
          </Button>
          <Link href="/today">
            <Button variant="ghost" size="md">
              Asosiy navbat →
            </Button>
          </Link>
        </div>
      </main>
    )
  }

  // ─── Active card ───
  const currentCard = cards[currentIdx]
  if (!currentCard) {
    setDone(true)
    return null
  }

  const progress = ((currentIdx + 1) / cards.length) * 100

  const handleNext = () => {
    setShowBack(false)
    const nextIdx = currentIdx + 1
    if (nextIdx >= cards.length) {
      setDone(true)
    } else {
      setCurrentIdx(nextIdx)
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      {/* Progress */}
      <div className="mb-8">
        <div className="flex items-baseline justify-between mb-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
            Tezkor mashq
          </span>
          <span className="font-mono text-[11px] text-ink tabular-nums">
            {currentIdx + 1} / {cards.length}
          </span>
        </div>
        <div className="h-1 rounded-pill bg-surface overflow-hidden">
          <div
            className="h-full rounded-pill bg-green-mid transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Card */}
      <article
        onClick={() => !showBack && setShowBack(true)}
        className={[
          'rounded-[var(--radius)] border border-border bg-surface-card p-8 min-h-[260px] flex flex-col justify-center',
          !showBack ? 'cursor-pointer hover:border-ink-soft' : '',
        ].join(' ')}
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft mb-3">
          {showBack ? 'Javob' : 'Savol'}
        </p>
        <p className="font-display text-[22px] leading-snug text-ink">
          {showBack ? currentCard.back : currentCard.front}
        </p>
        {!showBack ? (
          <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
            Tap to reveal · Javobni ko'rsatish
          </p>
        ) : null}
      </article>

      {/* Next button */}
      {showBack ? (
        <div className="mt-6 flex justify-center">
          <Button size="md" onClick={handleNext}>
            {currentIdx + 1 >= cards.length ? 'Yakunlash' : 'Keyingisi →'}
          </Button>
        </div>
      ) : null}
    </main>
  )
}
