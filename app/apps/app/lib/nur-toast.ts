'use client'

import { toast } from '@ilmmate/ui'

/**
 * Show a "+N Nur" toast notification.
 * Uses the orange brand color and a subtle sparkle prefix.
 */
export function showNurToast(amount: number, label?: string) {
  if (amount <= 0) return
  const text = label ? `+${amount} Nur · ${label}` : `+${amount} Nur`
  toast.success(text)
}

/** Helper for milestone awards (different label). */
export function showMilestoneToast(amount: number, levelName: string) {
  toast.success(`+${amount} Nur · ${levelName} ko'tarildingiz!`)
}
