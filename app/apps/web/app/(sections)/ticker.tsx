import { content } from '@/lib/marketing-content'

/**
 * Ticker — horizontal marquee of feature names below the hero.
 *
 * Implementation:
 *  - Items rendered twice (once visible, once for the seamless loop)
 *  - CSS animation `marquee` in globals.css translates the track by -50%
 *  - Hover pauses the animation
 *  - Reduced-motion users see a static row (no scroll)
 *
 * Border above and below for the "passing through" feel.
 */
export function Ticker() {
  // Render the items twice so the seam is invisible during the loop
  const items = [...content.ticker.items, ...content.ticker.items]

  return (
    <div
      className="overflow-hidden border-y border-border bg-cream py-4"
      aria-label="Imkoniyatlar ro'yxati"
    >
      <div className="marquee-track flex w-max items-center gap-9">
        {items.map((item, idx) => (
          <span
            key={`${item}-${idx}`}
            className="inline-flex shrink-0 items-center gap-2.5 font-mono text-[12px] uppercase tracking-[0.12em] text-ink-muted"
          >
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-orange" />
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}
