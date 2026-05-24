import { BookIcon, CardIcon, ConstellationIcon, PathIcon } from '@ilmmate/ui'
import { content } from '@/lib/marketing-content'
import { SectionTag } from '@/components/section-tag'
import { ScrollReveal } from '@/components/scroll-reveal'

/**
 * Sync — data layer section.
 *
 * Endi cream fonda. Header chap tomonda, asymmetric layout. Card'lar
 * tinch, hech narsa "shovqin qilmaydi". Pastdagi device strip har xil
 * ekanlar uchun (`hairline` divider'lar bilan).
 */
export function Sync() {
  return (
    <section className="bg-cream py-24 md:py-32">
      <div className="mx-auto max-w-[1280px] px-6 md:px-12">
        {/* Header — asymmetric, left-aligned */}
        <ScrollReveal>
          <header className="mb-14 grid grid-cols-1 gap-6 md:grid-cols-[1fr_1.2fr] md:items-end">
            <div>
              <SectionTag>{content.sync.tag}</SectionTag>
              <h2 className="font-display text-[clamp(36px,4.5vw,56px)] leading-[1.1] tracking-tight text-ink">
                {content.sync.title.part1}
                <br />
                <em className="italic text-green-mid">{content.sync.title.emphasis}</em>
              </h2>
            </div>
            <p className="text-[17px] leading-[1.7] text-ink-muted md:pl-8 md:border-l md:border-border md:pb-2">
              {content.sync.description}
            </p>
          </header>
        </ScrollReveal>

        {/* Cards — 4-column */}
        <ScrollReveal stagger>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <SyncCard
              icon={<BookIcon size={26} />}
              title={content.sync.cards[0].title}
              body={content.sync.cards[0].body}
              demo="12 ta xato qayd etildi"
            />
            <SyncCard
              icon={<CardIcon size={26} />}
              title={content.sync.cards[1].title}
              body={content.sync.cards[1].body}
              demo="E = mc² (Fizika)"
            />
            <SyncCard
              icon={<ConstellationIcon size={26} />}
              title={content.sync.cards[2].title}
              body={content.sync.cards[2].body}
              demo="Telefon ↔ Desktop"
            />
            <SyncCard
              icon={<PathIcon size={26} />}
              title={content.sync.cards[3].title}
              body={content.sync.cards[3].body}
              demo="Notion · Drive · Anki"
            />
          </div>
        </ScrollReveal>

        {/* Device strip — typographic, quiet */}
        <ScrollReveal>
          <div className="mt-14 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 border-t border-border pt-10 font-mono text-[12px] uppercase tracking-[0.14em] text-ink-soft">
            {content.sync.devices.map((device, idx) => (
              <span key={device} className="inline-flex items-center gap-8">
                {idx > 0 ? (
                  <span aria-hidden className="h-1 w-1 rounded-full bg-ink-soft/40" />
                ) : null}
                <span>{device}</span>
              </span>
            ))}
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}

function SyncCard({
  icon,
  title,
  body,
  demo,
}: {
  icon: React.ReactNode
  title: string
  body: string
  demo: string
}) {
  return (
    <article className="flex flex-col rounded-[var(--radius)] border border-border bg-surface-card p-6 transition-all duration-300 hover:border-border-strong hover:shadow-soft">
      <span
        aria-hidden
        className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] bg-green-light/15 text-green-mid"
      >
        {icon}
      </span>

      <h3 className="font-display text-[20px] leading-tight tracking-tight text-ink">
        {title}
      </h3>

      <p className="mt-2 text-[14px] leading-[1.65] text-ink-muted">{body}</p>

      <div className="mt-auto pt-5">
        <div className="inline-flex items-center gap-2 rounded-pill border border-border bg-cream px-3 py-1.5 font-mono text-[11px] text-ink-muted">
          <span aria-hidden className="h-1 w-1 rounded-full bg-green-mid" />
          <span>{demo}</span>
        </div>
      </div>
    </article>
  )
}
