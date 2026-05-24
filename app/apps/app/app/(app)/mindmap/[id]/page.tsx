'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { Button } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

/**
 * Mind map viewer page.
 *
 * MermaidRenderer is client-only — dynamic import with ssr:false to avoid
 * hydration mismatches and to lazy-load mermaid (~1MB).
 */

const MermaidRenderer = dynamic(
  () => import('@/components/mermaid-renderer').then((m) => m.MermaidRenderer),
  { ssr: false, loading: () => <Loading /> },
)

function Loading() {
  return (
    <div className="rounded-[var(--radius)] border border-border bg-cream h-[500px] flex items-center justify-center">
      <p className="font-mono text-[11px] uppercase tracking-widest text-ink-soft">
        Yuklanmoqda…
      </p>
    </div>
  )
}

export default function MindMapPage() {
  const params = useParams<{ id: string }>()
  const query = trpc.mindMap.get.useQuery({ mindMapId: params.id }, { retry: false })

  if (query.isLoading) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-10">
        <p className="font-mono text-[12px] uppercase tracking-widest text-ink-soft">
          Yuklanmoqda…
        </p>
      </main>
    )
  }

  if (query.error || !query.data) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-20 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-danger">
          Xato
        </p>
        <h1 className="mt-3 font-display text-[28px] text-ink">
          Aqliy xarita topilmadi
        </h1>
        <Link href="/materials" className="inline-block mt-6">
          <Button>Javonga qaytish</Button>
        </Link>
      </main>
    )
  }

  const m = query.data

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <header className="mb-6 flex items-baseline justify-between gap-4 flex-wrap">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
            Aqliy xarita
          </p>
          <h1 className="mt-2 font-display text-[32px] leading-tight tracking-tight text-ink">
            {m.title}
          </h1>
        </div>
        {m.documentId ? (
          <Link
            href={`/materials/${m.documentId}`}
            className="text-[13px] text-ink-soft hover:text-ink hover:underline no-underline"
          >
            ← Material'ga qaytish
          </Link>
        ) : null}
      </header>

      <MermaidRenderer source={m.mermaid} />
    </main>
  )
}
