import Link from 'next/link'
import { Button, SunriseIcon } from '@ilmmate/ui'
import { content } from '@/lib/marketing-content'
import { ScrollReveal } from '@/components/scroll-reveal'

/**
 * Final CTA — markazga joylashtirilgan sunrise + ikkita CTA.
 * Ikkinchi CTA endi VARK onboarding'ga olib boradi (o'rganish uslubini aniqlash).
 */
export function CTA() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.ilmmate.io'

  return (
    <section
      className="relative overflow-hidden bg-cream py-24 md:py-32"
      style={{
        background:
          'radial-gradient(ellipse 70% 90% at 50% 100%, rgba(255, 239, 145, 0.40) 0%, transparent 70%), var(--color-cream)',
      }}
    >
      <ScrollReveal>
        <div className="mx-auto max-w-[820px] px-6 text-center md:px-12">
          <SunriseIcon size={56} className="mx-auto mb-8 text-orange" />

          <h2 className="font-display text-[clamp(40px,5.5vw,64px)] leading-[1.08] tracking-tight text-ink">
            {content.cta.title.part1}
            <br />
            <em className="italic text-green-mid">{content.cta.title.emphasis}</em>
          </h2>

          <p className="mx-auto mt-5 max-w-[520px] text-[17px] leading-[1.65] text-ink-muted">
            {content.cta.body}
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link href={`${appUrl}/signup`}>
              <Button size="lg">{content.cta.primary} →</Button>
            </Link>
            <Link href={`${appUrl}/onboarding/vark`}>
              <Button variant="ghost" size="lg">
                {content.cta.secondary}
              </Button>
            </Link>
          </div>
        </div>
      </ScrollReveal>
    </section>
  )
}
