import { AuraIcon, ConstellationIcon, PathIcon, SparkIcon } from '@ilmmate/ui'
import { content } from '@/lib/marketing-content'
import { SectionTag } from '@/components/section-tag'
import { ScrollReveal } from '@/components/scroll-reveal'

/**
 * AI — sun'iy intellekt qatlamiga urg'u.
 *
 * Yangilanish: tickerni olib tashladim (cycling animation chalg'itadi).
 * O'rniga — har bir capability'da statik "stat box" qoladi. Bu yetarli
 * urg'u beradi.
 *
 * Layout: 2×2 grid. Har card top accent line (aura colors) bilan ajratiladi.
 * Hover'da aniq border + soya, lekin transform yo'q (tinch his uchun).
 */
export function AI() {
  return (
    <section
      id="ai"
      className="relative overflow-hidden bg-cream py-24 md:py-32"
      style={{
        background:
          'radial-gradient(ellipse 90% 50% at 50% 0%, rgba(255, 239, 145, 0.20) 0%, transparent 60%), var(--color-cream)',
      }}
    >
      <div className="relative mx-auto max-w-[1280px] px-6 md:px-12">
        {/* Header */}
        <ScrollReveal>
          <header className="mb-14 max-w-[680px]">
            <SectionTag>{content.ai.tag}</SectionTag>
            <h2 className="font-display text-[clamp(36px,4.5vw,56px)] leading-[1.1] tracking-tight text-ink">
              {content.ai.title.part1}{' '}
              <em className="italic text-green-mid">{content.ai.title.emphasis}</em>
            </h2>
            <p className="mt-5 max-w-[560px] text-[17px] leading-[1.7] text-ink-muted">
              {content.ai.description}
            </p>
          </header>
        </ScrollReveal>

        {/* Capabilities grid */}
        <ScrollReveal stagger>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <CapabilityCard
              data={content.ai.capabilities[0]}
              icon={<AuraIcon size={26} />}
              accentColor="var(--color-aura-it)"
            />
            <CapabilityCard
              data={content.ai.capabilities[1]}
              icon={<PathIcon size={26} />}
              accentColor="var(--color-aura-econ)"
            />
            <CapabilityCard
              data={content.ai.capabilities[2]}
              icon={<ConstellationIcon size={26} />}
              accentColor="var(--color-aura-lang)"
            />
            <CapabilityCard
              data={content.ai.capabilities[3]}
              icon={<SparkIcon size={26} />}
              accentColor="var(--color-aura-hum)"
            />
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}

type Capability = (typeof content.ai.capabilities)[number]

function CapabilityCard({
  data,
  icon,
  accentColor,
}: {
  data: Capability
  icon: React.ReactNode
  accentColor: string
}) {
  return (
    <article
      className="group relative overflow-hidden rounded-[var(--radius)] border border-border bg-surface-card p-7 transition-all duration-300 hover:border-border-strong hover:shadow-soft"
    >
      {/* Top accent line — quiet */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-[2px]"
        style={{ background: accentColor }}
      />

      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="inline-flex h-12 w-12 items-center justify-center rounded-[var(--radius-sm)]"
            style={{
              backgroundColor: `color-mix(in srgb, ${accentColor} 12%, transparent)`,
              color: accentColor,
            }}
          >
            {icon}
          </span>
          <span className="font-mono text-[12px] font-medium tracking-[0.12em] text-ink-soft">
            {data.prefix}
          </span>
        </div>

        {/* Stat box — right aligned */}
        <div className="text-right">
          <p
            className="font-display text-[32px] leading-none"
            style={{ color: accentColor }}
          >
            {data.stat.value}
          </p>
          <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
            {data.stat.label}
          </p>
        </div>
      </div>

      <h3 className="mt-6 font-display text-[22px] leading-tight tracking-tight text-ink">
        {data.title}
      </h3>
      <p className="mt-3 text-[15px] leading-[1.65] text-ink-muted">{data.body}</p>
    </article>
  )
}
