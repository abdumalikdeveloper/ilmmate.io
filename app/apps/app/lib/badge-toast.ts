'use client'

import { toast } from '@ilmmate/ui'

export type UnlockedBadge = {
  id: string
  name: string
  description: string
  icon: string
  tier: 'bronze' | 'silver' | 'gold' | 'legendary'
}

/**
 * Show a badge-unlocked toast with the icon + name.
 * For multiple badges in one action, calls itself sequentially with small delay.
 */
export function showBadgeToast(badge: UnlockedBadge) {
  toast.success(`${badge.icon} Yutuq: ${badge.name}`)
}

/**
 * Show multiple badge toasts in sequence (300ms apart so they don't pile up).
 */
export function showBadgeToasts(badges: UnlockedBadge[]) {
  badges.forEach((b, idx) => {
    setTimeout(() => showBadgeToast(b), idx * 350)
  })
}
