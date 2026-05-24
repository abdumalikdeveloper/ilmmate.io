'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  AuraIcon,
  BookIcon,
  Button,
  CardIcon,
  ConstellationIcon,
  PathIcon,
  SunriseIcon,
  uz,
} from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

/**
 * VARK result — visualize V/A/R/K scores and dominant style.
 *
 * Source of result data, in order of priority:
 *   1. sessionStorage 'vark.lastResult' (just-submitted, no refetch)
 *   2. tRPC vark.getMyResult (fallback — page refreshed or direct nav)
 *
 * Layout:
 *   - Big "Sizning uslubingiz" header + dominant style name
 *   - 4 bars showing V/A/R/K with the highest highlighted
 *   - Short explanation under each
 *   - "Davom etish" → /onboarding/subject
 */

type VarkResult = {
  v: number
  a: number
  r: number
  k: number
  dominant: 'V' | 'A' | 'R' | 'K' | 'multimodal'
  tied: string[]
}

const STYLES = {
  V: {
    name: 'Vizual',
    description: 'Rasm, diagramma va vizual modellar orqali o\'rganasiz',
    icon: AuraIcon,
    color: 'var(--color-aura-it)',
  },
  A: {
    name: 'Auditoriy',
    description: 'Eshitish va og\'zaki tushuntirish orqali o\'rganasiz',
    icon: ConstellationIcon,
    color: 'var(--color-aura-lang)',
  },
  R: {
    name: 'O\'qish va yozish',
    description: 'Matn va yozma materiallar orqali o\'rganasiz',
    icon: BookIcon,
    color: 'var(--color-aura-econ)',
  },
  K: {
    name: 'Kinestetik',
    description: 'Amaliyot va tajriba orqali o\'rganasiz',
    icon: PathIcon,
    color: 'var(--color-aura-hum)',
  },
} as const

export default function ResultPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  // If user came from dashboard (retaking VARK), go back to dashboard.
  // Otherwise, this is initial onboarding — continue to profile.
  const fromDashboard = searchParams.get('from') === 'dashboard'
  const nextHref = fromDashboard ? '/dashboard' : '/onboarding/profile'
  const [result, setResult] = useState<VarkResult | null>(null)

  // Server fallback — fires only if sessionStorage is empty
  const serverResult = trpc.vark.getMyResult.useQuery(undefined, {
    enabled: result === null,
    staleTime: Infinity,
  })

  useEffect(() => {
    try {
      const cached = sessionStorage.getItem('vark.lastResult')
      if (cached) {
        setResult(JSON.parse(cached) as VarkResult)
        return
      }
    } catch {
      // sessionStorage unavailable — fall through to server query
    }
  }, [])

  useEffect(() => {
    if (result === null && serverResult.data) {
      // Server returns the persisted style — convert to our shape
      setResult({
        v: serverResult.data.v,
        a: serverResult.data.a,
        r: serverResult.data.r,
        k: serverResult.data.k,
        dominant: serverResult.data.dominant,
        tied: [],
      })
    }
  }, [result, serverResult.data])

  if (!result) {
    if (serverResult.isLoading) {
      return (
        <div className="mx-auto flex min-h-[60vh] max-w-2xl items-center justify-center">
          <p className="font-mono text-[12px] uppercase tracking-widest text-ink-soft">
            Yuklanmoqda…
          </p>
        </div>
      )
    }
    // No result at all — they probably hit this page directly without VARK
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center text-center">
        <p className="text-ink-muted">Hali natija yo'q. VARK testni boshlang.</p>
        <Button className="mt-6" onClick={() => router.push('/onboarding/vark')}>
          Testga o'tish
        </Button>
      </div>
    )
  }

  const max = Math.max(result.v, result.a, result.r, result.k)
  const isMultimodal = result.dominant === 'multimodal'
  const dominantStyle = isMultimodal ? null : STYLES[result.dominant]
  const DominantIcon = dominantStyle?.icon ?? SunriseIcon

  return (
    <div className="mx-auto flex max-w-2xl flex-col">
      {/* Header */}
      <header className="text-center pt-4">
        <span
          aria-hidden
          className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-full"
          style={{
            backgroundColor: `color-mix(in srgb, ${dominantStyle?.color ?? 'var(--color-green-mid)'} 14%, transparent)`,
            color: dominantStyle?.color ?? 'var(--color-green-mid)',
          }}
        >
          <DominantIcon size={28} />
        </span>

        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          {uz.vark.result.title}
        </p>

        <h1 className="mt-3 font-display text-[clamp(40px,5vw,56px)] leading-[1.05] tracking-tight text-ink">
          {isMultimodal ? (
            <em className="italic text-green-mid">{uz.vark.result.multimodal}</em>
          ) : (
            <em
              className="italic"
              style={{ color: dominantStyle?.color }}
            >
              {dominantStyle?.name}
            </em>
          )}
        </h1>

        <p className="mx-auto mt-4 max-w-md text-[15px] leading-[1.65] text-ink-muted">
          {isMultimodal ? uz.vark.result.multimodal_desc : dominantStyle?.description}
        </p>
      </header>

      {/* Scores bars */}
      <section className="mt-12 rounded-[var(--radius)] border border-border bg-surface-card p-7">
        <p className="mb-5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          Sizning ballaringiz
        </p>
        <div className="flex flex-col gap-5">
          {(['V', 'A', 'R', 'K'] as const).map((key) => {
            const score = result[key.toLowerCase() as 'v' | 'a' | 'r' | 'k']
            const style = STYLES[key]
            const isMax = score === max
            const pct = max > 0 ? (score / max) * 100 : 0

            return (
              <div key={key} className="flex items-center gap-4">
                {/* Letter chip */}
                <span
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-[14px]"
                  style={{
                    backgroundColor: isMax
                      ? style.color
                      : `color-mix(in srgb, ${style.color} 14%, transparent)`,
                    color: isMax ? 'var(--color-cream)' : style.color,
                  }}
                >
                  {key}
                </span>

                {/* Style name + bar */}
                <div className="flex-1 min-w-0">
                  <div className="mb-1.5 flex items-baseline justify-between gap-2">
                    <p
                      className={[
                        'text-[14px]',
                        isMax ? 'font-medium text-ink' : 'text-ink-muted',
                      ].join(' ')}
                    >
                      {style.name}
                    </p>
                    <p className="font-mono text-[12px] text-ink-soft tabular-nums">
                      {score}
                    </p>
                  </div>
                  <div className="relative h-1.5 overflow-hidden rounded-pill bg-surface">
                    <div
                      className="absolute inset-y-0 left-0 rounded-pill transition-all duration-700 ease-out"
                      style={{
                        width: `${pct}%`,
                        background: style.color,
                        opacity: isMax ? 1 : 0.55,
                      }}
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Continue */}
      <div className="mt-10 flex justify-center">
        <Button size="lg" onClick={() => router.push(nextHref)}>
          {uz.vark.result.continue} →
        </Button>
      </div>
    </div>
  )
}
