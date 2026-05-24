'use client'

import { useEffect } from 'react'
import Link from 'next/link'

/**
 * Top-level error boundary for unhandled errors in app routes.
 * Next.js renders this when a server or client error escapes.
 */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // Surface to console — Sentry would hook in here in production
    console.error('[GlobalError]', error)
  }, [error])

  return (
    <main className="min-h-screen flex items-center justify-center bg-cream px-6 py-12">
      <div className="max-w-md text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          Xatolik
        </p>

        <h1 className="mt-4 font-display text-[42px] leading-tight tracking-tight text-ink">
          Nimadir <em className="italic text-ink-soft">noto'g'ri ketdi</em>
        </h1>

        <p className="mt-5 text-[14px] leading-relaxed text-ink-muted">
          Texnik xatolik yuz berdi. Iltimos, qayta urinib ko'ring. Agar muammo
          davom etsa, sahifani yangilang yoki bizga xabar bering.
        </p>

        {error.digest ? (
          <p className="mt-4 font-mono text-[10px] text-ink-soft">
            Xato kodi: {error.digest}
          </p>
        ) : null}

        <div className="mt-9 flex gap-3 justify-center flex-wrap">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-pill bg-ink text-cream px-5 py-2.5 text-[13px] font-medium hover:bg-ink-muted transition-colors"
          >
            Qayta urinish
          </button>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-pill border border-border bg-transparent px-5 py-2.5 text-[13px] font-medium text-ink no-underline hover:border-ink-soft transition-colors"
          >
            Bosh sahifaga
          </Link>
        </div>
      </div>
    </main>
  )
}
