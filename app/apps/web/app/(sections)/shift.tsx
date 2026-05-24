import { BookIcon, ConstellationIcon } from '@ilmmate/ui'
import { content } from '@/lib/marketing-content'
import { SectionTag } from '@/components/section-tag'
import { ScrollReveal } from '@/components/scroll-reveal'

/**
 * Shift — passive vs active.
 *
 * Endi cream fonda. Ajratish quyidagilar orqali:
 *   - Sub-surface (bg-surface) bilan biroz quyiroq tekisilik
 *   - Diagonal divider chiziq ikkala card o'rtasida
 *   - Passive card: muted, ink-soft toned
 *   - Active card: gradient (yellow → green-light), kuchli border
 *
 * Hech qanday qora yo'q. Kontrast tipografika va rang nuansi orqali.
 */
export function Shift() {
  return (
    <section className="bg-surface py-24 md:py-32">
      <div className="mx-auto max-w-[1280px] px-6 md:px-12">
        {/* Header */}
        <ScrollReveal>
          <header className="mx-auto max-w-[680px] text-center mb-14">
            <SectionTag>{content.shift.tag}</SectionTag>
            <h2 className="font-display text-[clamp(36px,4.5vw,56px)] leading-[1.1] tracking-tight text-ink">
              {content.shift.title.part1}{' '}
              <em className="italic text-green-mid">{content.shift.title.emphasis}</em>{' '}
              {content.shift.title.part2}
            </h2>
            <p className="mx-auto mt-5 max-w-[560px] text-[17px] leading-[1.7] text-ink-muted">
              {content.shift.description}
            </p>
          </header>
        </ScrollReveal>

        {/* Comparison */}
        <ScrollReveal stagger>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-[1fr_auto_1fr] md:items-stretch md:gap-6">
            {/* Passive card — quiet, muted */}
            <article className="rounded-[var(--radius)] border border-border bg-cream p-7">
              <div className="mb-5 flex items-center gap-3">
                <span
                  aria-hidden
                  className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] bg-surface text-ink-soft"
                >
                  <BookIcon size={22} />
                </span>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
                    An'anaviy
                  </p>
                  <h3 className="font-display text-[22px] leading-tight text-ink-muted">
                    {content.shift.cards.passive.label}
                  </h3>
                </div>
              </div>
              <p className="text-[15px] leading-[1.7] text-ink-muted">
                {content.shift.cards.passive.body}
              </p>
              <ul className="mt-5 flex flex-col gap-1.5 text-[12px] text-ink-soft">
                <li className="flex items-center gap-2 font-mono">
                  <span className="text-ink-soft/60">—</span>
                  <span>Shaxsiylashtirish yo'q</span>
                </li>
                <li className="flex items-center gap-2 font-mono">
                  <span className="text-ink-soft/60">—</span>
                  <span>Qaytaracha javob yo'q</span>
                </li>
              </ul>
            </article>

            {/* Divider */}
            <div
              aria-hidden
              className="hidden md:flex flex-col items-center justify-center gap-3"
            >
              <span className="block h-20 w-px bg-border-strong" />
              <span className="font-display text-[18px] italic text-ink-soft">vs</span>
              <span className="block h-20 w-px bg-border-strong" />
            </div>

            {/* Active card — gradient warmth */}
            <article
              className="relative rounded-[var(--radius)] border-[1.5px] border-green-mid/30 p-7"
              style={{
                background:
                  'linear-gradient(135deg, rgba(255,239,145,0.30) 0%, rgba(154,216,114,0.18) 100%)',
              }}
            >
              <div className="mb-5 flex items-center gap-3">
                <span
                  aria-hidden
                  className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] bg-green-mid text-cream"
                >
                  <ConstellationIcon size={22} />
                </span>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-green-mid">
                    ilmmate
                  </p>
                  <h3 className="font-display text-[22px] leading-tight text-ink">
                    {content.shift.cards.active.label}
                  </h3>
                </div>
              </div>
              <p className="text-[15px] leading-[1.7] text-ink">
                {content.shift.cards.active.body}
              </p>
              <ul className="mt-5 flex flex-col gap-1.5 text-[12px] text-ink-muted">
                <li className="flex items-center gap-2 font-mono">
                  <span className="text-green-mid">→</span>
                  <span>Sizning miyangizga moslashadi</span>
                </li>
                <li className="flex items-center gap-2 font-mono">
                  <span className="text-green-mid">→</span>
                  <span>Zaifliklar oldindan topiladi</span>
                </li>
              </ul>
            </article>
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}
