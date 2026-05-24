import Link from 'next/link'
import { Button } from '@ilmmate/ui'
import { content } from '@/lib/marketing-content'
import { HeroVisual } from '@/components/hero-visual'

/**
 * Hero — sahifaning birinchi ko'rinishi.
 *
 * Chap: tag + sarlavha + tavsif + ikkita CTA + jonli statistika qatori.
 * O'ng: yangi interaktiv "fikrlash to'ri" (HeroVisual).
 *
 * Entrance animatsiyalari — elementlar staggered ravishda yorishadi
 * (`hero-stagger` utility globals.css'da). prefers-reduced-motion'ni hurmat
 * qiladi.
 */
export function Hero() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.ilmmate.io'
  const { headline } = content.hero

  return (
    <section className="hero-atmosphere relative overflow-hidden pt-32 pb-20 md:pt-40 md:pb-28">
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-12 px-6 md:grid-cols-[1.05fr_1fr] md:gap-12 md:px-12">
        {/* Left column — copy */}
        <div className="relative z-10 hero-stagger">
          {/* Tag pill — slogan */}
          <div
            className="hero-stagger-item mb-7 inline-flex items-center gap-2 rounded-pill border border-orange/30 bg-yellow px-3.5 py-1.5"
            style={{ animationDelay: '0ms' }}
          >
            <span aria-hidden className="brand-dot h-1.5 w-1.5 rounded-full bg-orange" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7A5500]">
              {content.hero.tag}
            </span>
          </div>

          {/* Headline */}
          <h1
            className="hero-stagger-item font-display text-[clamp(42px,5.2vw,72px)] leading-[1.04] tracking-tight text-ink"
            style={{ animationDelay: '80ms' }}
          >
            {headline.line1} <span className="text-green-mid">{headline.line1Suffix}</span>
            <br />
            <em className="italic text-green-mid">{headline.line2}</em> {headline.line2Suffix}
            <br />
            <span
              className="text-transparent"
              style={{
                WebkitTextStroke: '1.5px var(--color-green-mid)',
              }}
            >
              {headline.line3}
            </span>
          </h1>

          {/* Description */}
          <p
            className="hero-stagger-item mt-6 max-w-[500px] text-[17px] font-light leading-[1.65] text-ink-muted"
            style={{ animationDelay: '160ms' }}
          >
            {content.hero.description}
          </p>

          {/* CTAs */}
          <div
            className="hero-stagger-item mt-9 flex flex-wrap items-center gap-3"
            style={{ animationDelay: '240ms' }}
          >
            <Link href={`${appUrl}/signup`}>
              <Button size="lg">{content.hero.primaryCta} →</Button>
            </Link>
            <Link href={`${appUrl}/onboarding/vark`}>
              <Button variant="ghost" size="lg">
                {content.hero.secondaryCta}
              </Button>
            </Link>
          </div>

          {/* Credibility line with live indicator dot */}
          <div
            className="hero-stagger-item mt-12 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-ink-muted"
            style={{ animationDelay: '320ms' }}
          >
            {content.hero.credibility.map((item, idx) => (
              <span key={item} className="inline-flex items-center gap-3">
                {idx > 0 ? (
                  <span aria-hidden className="h-1 w-1 rounded-full bg-ink-soft/40" />
                ) : null}
                <span className="inline-flex items-center gap-2">
                  <span
                    aria-hidden
                    className="h-1.5 w-1.5 rounded-full bg-green-mid"
                    style={{
                      animation: idx === 0 ? 'brand-pulse 2.4s ease-in-out infinite' : undefined,
                    }}
                  />
                  {item}
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* Right column — visual */}
        <div className="relative flex items-center justify-center hero-stagger-item" style={{ animationDelay: '400ms' }}>
          <HeroVisual />
        </div>
      </div>
    </section>
  )
}
