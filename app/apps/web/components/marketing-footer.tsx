import Link from 'next/link'
import { content } from '@/lib/marketing-content'

/**
 * MarketingFooter — closes out the marketing site.
 *
 * Grid: brand on left, 3 link columns on right. On mobile, brand on top
 * then columns stacked.
 *
 * No social icon row (Telegram link is in Community column). No newsletter
 * signup — we collect leads through the app signup, not via the marketing
 * footer.
 */
export function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-cream py-16 md:py-20">
      <div className="mx-auto max-w-[1280px] px-6 md:px-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.5fr_repeat(3,1fr)]">
          {/* Brand block */}
          <div className="max-w-[360px]">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 font-display text-[22px] text-green-mid no-underline"
            >
              <span aria-hidden className="brand-dot h-2 w-2 rounded-full bg-orange" />
              ilmmate
            </Link>
            <p className="mt-4 text-[14px] leading-[1.65] text-ink-muted">
              {content.footer.tagline}
            </p>
          </div>

          {/* Link columns */}
          {content.footer.columns.map((col) => (
            <div key={col.title}>
              <h3 className="mb-4 font-mono text-[11px] uppercase tracking-[0.1em] text-ink-soft">
                {col.title}
              </h3>
              <ul className="flex flex-col gap-2.5">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-[14px] text-ink-muted no-underline transition-colors hover:text-green-mid"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom strip */}
        <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 sm:flex-row sm:items-center">
          <p className="text-[13px] text-ink-soft">{content.footer.copyright}</p>
          <p className="font-mono text-[11px] text-ink-soft">{content.footer.version}</p>
        </div>
      </div>
    </footer>
  )
}
