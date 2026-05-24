import Link from 'next/link'

/**
 * 404 page — shown for any unmatched route.
 * Uses brand colors and tone — symbolic, no fluff.
 */
export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-cream px-6 py-12">
      <div className="max-w-md text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          404
        </p>

        <h1 className="mt-4 font-display text-[48px] leading-none tracking-tight text-ink">
          Yo'l <em className="italic text-ink-soft">topilmadi</em>
        </h1>

        <p className="mt-5 text-[14px] leading-relaxed text-ink-muted">
          Bunday sahifa mavjud emas. Balki havola eskirgan yoki noto'g'ri yozilgan.
        </p>

        <div className="mt-9 flex gap-3 justify-center flex-wrap">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-pill bg-ink text-cream px-5 py-2.5 text-[13px] font-medium no-underline hover:bg-ink-muted transition-colors"
          >
            Bosh sahifaga qaytish →
          </Link>
          <Link
            href="/materials"
            className="inline-flex items-center gap-2 rounded-pill border border-border bg-transparent px-5 py-2.5 text-[13px] font-medium text-ink no-underline hover:border-ink-soft transition-colors"
          >
            Javonga
          </Link>
        </div>
      </div>
    </main>
  )
}
