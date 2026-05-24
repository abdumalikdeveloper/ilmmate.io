'use client'

import { useState, useCallback } from 'react'

export type UnlockedBadge = {
  id: string
  name: string
  description: string
  icon: string
  tier: 'bronze' | 'silver' | 'gold' | 'legendary'
}

/**
 * Hook to manage a queue of unlocked badges. Multiple badges can unlock
 * at once (e.g. a high-streak review hits both "100 cards" and "100 days"),
 * but we show them one modal at a time.
 *
 * Usage:
 *   const { current, enqueue, dismiss } = useBadgeQueue()
 *   ...
 *   onSuccess: (res) => enqueue(res.newBadges)
 *   ...
 *   {current ? <BadgeUnlockedModal badge={current} onClose={dismiss} /> : null}
 */
export function useBadgeQueue() {
  const [queue, setQueue] = useState<UnlockedBadge[]>([])

  const enqueue = useCallback((badges: UnlockedBadge[] | undefined) => {
    if (!badges || badges.length === 0) return
    setQueue((q) => [...q, ...badges])
  }, [])

  const dismiss = useCallback(() => {
    setQueue((q) => q.slice(1))
  }, [])

  return {
    current: queue[0] ?? null,
    enqueue,
    dismiss,
    pending: queue.length,
  }
}
