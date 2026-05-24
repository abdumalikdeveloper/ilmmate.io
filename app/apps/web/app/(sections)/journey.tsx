import { content } from '@/lib/marketing-content'
import { SectionTag } from '@/components/section-tag'
import { ScrollReveal } from '@/components/scroll-reveal'

/**
 * Journey — vertikal taymlayn, 5 qadam.
 *
 * Birinchi qadam vizual ravishda ajratiladi (to'ldirilgan circle).
 * Har qadam scroll'da paydo bo'ladi (stagger animatsiyasi).
 */
export function Journey() {
  return (
    <section id="journey" className="bg-surface py-24 md:py-32">
      <div className="mx-auto max-w-[1280px] px-6 md:px-12">
        <ScrollReveal>
          <header className="mb-16 max-w-[640px]">
            <SectionTag>{content.journey.tag}</SectionTag>
            <h2 className="font-display text-[clamp(36px,4.5vw,56px)] leading-[1.1] tracking-tight text-ink">
              {content.journey.title.part1}{' '}
              <em className="italic text-green-mid">{content.journey.title.emphasis}</em>
            </h2>
            <p className="mt-4 max-w-[560px] text-[17px] leading-[1.7] text-ink-muted">
              {content.journey.description}
            </p>
          </header>
        </ScrollReveal>

        <ScrollReveal stagger>
          <ol className="relative mx-auto max-w-[720px]">
            {/* Vertical rail with gradient */}
            <div
              aria-hidden
              className="absolute left-[19px] top-3 bottom-3 w-px"
              style={{
                background:
                  'linear-gradient(to bottom, var(--color-green-mid) 0%, var(--color-border-strong) 100%)',
              }}
            />

            {content.journey.steps.map((step, idx) => (
              <li key={idx} className="relative mb-10 pl-16 last:mb-0">
                <span
                  aria-hidden
                  className={[
                    'absolute left-0 top-0 inline-flex h-10 w-10 items-center justify-center rounded-full font-display text-[18px]',
                    idx === 0
                      ? 'bg-green-mid text-cream shadow-[0_0_0_4px_var(--color-surface),0_0_20px_rgba(70,132,50,0.30)]'
                      : 'border-2 border-green-mid/40 bg-cream text-green-mid',
                  ].join(' ')}
                >
                  {idx + 1}
                </span>

                <h3 className="font-display text-[22px] leading-tight tracking-tight text-ink">
                  {step.title}
                </h3>
                <p className="mt-2 text-[15px] leading-[1.7] text-ink-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </ScrollReveal>
      </div>
    </section>
  )
}
