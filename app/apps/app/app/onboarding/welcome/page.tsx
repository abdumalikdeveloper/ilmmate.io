'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button, SunriseIcon, uz } from '@ilmmate/ui'

/**
 * Onboarding welcome — frames the VARK questionnaire.
 *
 * Two CTAs:
 *  - "Boshlash" → /onboarding/vark
 *  - "Hozircha o'tkazib yuborish" → /onboarding/profile (skip VARK)
 *
 * Per Phase 3 decisions: VARK is fully optional. Users can complete it
 * later from the dashboard.
 */
export default function WelcomePage() {
  const router = useRouter()

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-2xl flex-col items-center justify-center text-center">
      {/* Brand mark */}
      <span
        aria-hidden
        className="mb-7 inline-flex h-16 w-16 items-center justify-center rounded-full bg-yellow/40 text-orange"
      >
        <SunriseIcon size={32} />
      </span>

      <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
        1-qadam · O'rganish uslubini aniqlash
      </p>

      <h1 className="font-display text-[clamp(36px,5vw,52px)] leading-[1.08] tracking-tight text-ink">
        {uz.vark.welcome.title}
      </h1>

      <p className="mt-5 max-w-md text-[16px] leading-[1.65] text-ink-muted">
        {uz.vark.welcome.subtitle}
      </p>

      <div className="mt-10 flex flex-col items-center gap-3">
        <Link href="/onboarding/vark">
          <Button size="lg">{uz.vark.welcome.start} →</Button>
        </Link>

        <button
          type="button"
          onClick={() => router.push('/onboarding/profile')}
          className="text-[14px] text-ink-soft hover:text-ink hover:underline"
        >
          {uz.vark.welcome.skip}
        </button>
      </div>

      <p className="mt-12 max-w-sm text-[12px] leading-relaxed text-ink-soft">
        {uz.vark.welcome.skip_note}
      </p>
    </div>
  )
}
