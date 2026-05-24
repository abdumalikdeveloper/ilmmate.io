import { AuraIcon, BookIcon, CardIcon, PathIcon } from '@ilmmate/ui'
import { content } from '@/lib/marketing-content'
import { SectionTag } from '@/components/section-tag'
import { ScrollReveal } from '@/components/scroll-reveal'

/**
 * Features — 4 pillar grid with hover-revealed mini-examples.
 *
 * Layout:
 *   ┌─────────────────┬──────────┐
 *   │  A (wide)       │  B (tall)│
 *   ├────────┬────────┤          │
 *   │  C     │  D     │          │
 *   └────────┴────────┴──────────┘
 *
 * Har bir card hover qilinganda pastda mini-misol ko'rsatadi —
 * `before` (foydalanuvchi inputi) va `after` (ilmmate natijasi). Bu
 * konkret misol orqali abstrakt va'dani aniqlashtiradi.
 */
export function Features() {
  return (
    <section id="features" className="bg-cream py-24 md:py-32">
      <div className="mx-auto max-w-[1280px] px-6 md:px-12">
        {/* Section header */}
        <ScrollReveal>
          <header className="mb-14 max-w-[640px]">
            <SectionTag>{content.features.tag}</SectionTag>
            <h2 className="font-display text-[clamp(36px,4.5vw,56px)] leading-[1.1] tracking-tight text-ink">
              {content.features.title.part1}
              <br />
              <em className="italic text-green-mid">{content.features.title.emphasis}</em>
            </h2>
            <p className="mt-4 max-w-[560px] text-[17px] leading-[1.7] text-ink-muted">
              {content.features.description}
            </p>
          </header>
        </ScrollReveal>

        <ScrollReveal stagger>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:grid-rows-[auto_auto] lg:grid-cols-3">
            {/* A — wide */}
            <PillarCard
              pillar={content.features.pillars[0]}
              icon={<AuraIcon size={28} />}
              className="lg:col-span-2"
            >
              <ChipsRow chips={content.features.pillars[0].chips ?? []} />
              <ExamplePanel example={content.features.pillars[0].example} />
            </PillarCard>

            {/* B — tall (spans 2 rows on lg) */}
            <PillarCard
              pillar={content.features.pillars[1]}
              icon={<BookIcon size={28} />}
              className="lg:row-span-2"
            >
              <ChipsRow chips={content.features.pillars[1].chips ?? []} />

              {/* Processing demo — bu hover'siz, doim ko'rinadi */}
              <div className="mt-6 rounded-[var(--radius-sm)] border border-border bg-surface p-3.5">
                <p className="mb-2 font-mono text-[11px] text-ink-soft">
                  // qayta ishlanmoqda
                </p>
                <p className="font-mono text-[12px] text-green-mid">
                  ► biologiya_4-bob.mp4
                </p>
                <p className="mt-1 font-mono text-[11px] text-ink-soft">
                  Transkripsiya · Xulosa · Flashkartalar tayyor
                </p>
                <div className="mt-2 h-1 overflow-hidden rounded-pill bg-border">
                  <div className="h-full w-[78%] rounded-pill bg-green-mid" />
                </div>
              </div>

              <ExamplePanel example={content.features.pillars[1].example} />
            </PillarCard>

            {/* C — Learning instruments */}
            <PillarCard
              pillar={content.features.pillars[2]}
              icon={<CardIcon size={28} />}
            >
              <ChipsRow chips={content.features.pillars[2].chips ?? []} />
              <ExamplePanel example={content.features.pillars[2].example} />
            </PillarCard>

            {/* D — Specialized modes */}
            <PillarCard
              pillar={content.features.pillars[3]}
              icon={<PathIcon size={28} />}
            >
              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {content.features.pillars[3].modes?.map((mode) => (
                  <div
                    key={mode.name}
                    className="rounded-[var(--radius-sm)] border border-border bg-surface px-3 py-2 transition-colors hover:border-green-mid/40 hover:bg-cream"
                  >
                    <p className="text-[13px] font-medium text-ink">{mode.name}</p>
                    <p className="mt-0.5 text-[11px] text-ink-soft">{mode.desc}</p>
                  </div>
                ))}
              </div>
            </PillarCard>
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}

// ─── Sub-components ─────────────────────────────────────────

type Pillar = (typeof content.features.pillars)[number]

function PillarCard({
  pillar,
  icon,
  className,
  children,
}: {
  pillar: Pillar
  icon: React.ReactNode
  className?: string
  children?: React.ReactNode
}) {
  return (
    <article
      className={[
        'feature-card-interactive card-lift relative flex flex-col overflow-hidden rounded-[var(--radius)] border border-border bg-surface-card p-7',
        className ?? '',
      ].join(' ')}
    >
      {/* Pillar prefix tag */}
      <div className="mb-5 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-green-mid">
        <span className="font-display text-[16px] text-green-mid">{pillar.prefix}</span>
        <span aria-hidden className="h-px w-3 bg-green-mid/40" />
        <span>{pillar.label}</span>
      </div>

      {/* Icon */}
      <span aria-hidden className="mb-4 inline-flex text-green-mid">
        {icon}
      </span>

      {/* Title */}
      <h3 className="font-display text-[24px] leading-tight tracking-tight text-ink">
        {pillar.title}
      </h3>

      {/* Body */}
      <p className="mt-3 text-[15px] leading-[1.65] text-ink-muted">{pillar.body}</p>

      {/* Slot for chips / extra content */}
      <div className="mt-auto pt-5">{children}</div>
    </article>
  )
}

function ChipsRow({ chips }: { chips: readonly string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {chips.map((chip) => (
        <span
          key={chip}
          className="inline-flex items-center rounded-pill border border-border bg-cream px-3 py-1 text-[12px] text-ink-muted transition-colors hover:border-green-mid/40 hover:bg-yellow/30 hover:text-ink"
        >
          {chip}
        </span>
      ))}
    </div>
  )
}

/**
 * ExamplePanel — hover qilinganda ochiluvchi mini-misol.
 * `.example-panel` CSS class globals.css'da max-height transition bilan
 * boshqariladi. parent card'da `.feature-card-interactive` class bo'lsa,
 * hover qilganda ochiladi.
 */
function ExamplePanel({
  example,
}: {
  example?: { before: string; beforeText: string; after: string; afterText: string }
}) {
  if (!example) return null

  return (
    <div className="example-panel mt-5">
      <div className="rounded-[var(--radius-sm)] border border-dashed border-border-strong bg-cream p-3.5">
        <div className="flex items-start gap-3 text-[12px]">
          <span className="shrink-0 font-mono uppercase tracking-[0.08em] text-ink-soft">
            {example.before}
          </span>
          <span aria-hidden className="text-ink-soft">→</span>
          <span className="text-ink-muted">{example.beforeText}</span>
        </div>
        <div className="mt-2 flex items-start gap-3 text-[12px]">
          <span className="shrink-0 font-mono uppercase tracking-[0.08em] text-green-mid">
            {example.after}
          </span>
          <span aria-hidden className="text-green-mid">→</span>
          <span className="text-ink">{example.afterText}</span>
        </div>
      </div>
    </div>
  )
}
