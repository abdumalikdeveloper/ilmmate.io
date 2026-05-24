'use client'

import { useEffect, useState } from 'react'
import { trpc } from '@/lib/trpc'

/**
 * Compact pill showing user's current level + progress to next.
 * Used in dashboard header below the user's name.
 *
 * Client-only render (gated on mount) to avoid SSR/CSR hydration
 * mismatch: the tRPC query resolves only on the client, so the server
 * always renders nothing while the client renders the pill once data
 * arrives. Rendering nothing on the first client paint too keeps the
 * trees identical through hydration.
 */
export function NurLevelPill() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const statusQuery = trpc.nur.getStatus.useQuery(undefined, {
    staleTime: 15_000,
    enabled: mounted,
  })

  if (!mounted || statusQuery.isLoading || !statusQuery.data) {
    return null
  }

  const status = statusQuery.data
  const progress = Math.round(status.progressToNext * 100)

  return (
    <div className="mt-2 inline-flex items-center gap-2.5">
      <span
        className="inline-flex items-center gap-1.5 rounded-pill px-2.5 py-0.5 text-[12px] font-medium"
        style={{
          background: `${status.level.color}33`,
          color: 'var(--color-ink)',
          border: `1px solid ${status.level.color}`,
        }}
      >
        <span
          className="inline-block w-1.5 h-1.5 rounded-full"
          style={{
            background: status.level.color,
            boxShadow: status.level.glow
              ? `0 0 4px ${status.level.color}`
              : undefined,
          }}
        />
        {status.level.name}
      </span>
      {status.next ? (
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft tabular-nums">
          {progress}% → {status.next.name}
        </span>
      ) : (
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-orange">
          MAX daraja
        </span>
      )}
    </div>
  )
}
