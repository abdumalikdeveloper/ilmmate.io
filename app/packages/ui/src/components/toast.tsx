'use client'

import { Toaster as SonnerToaster, toast as sonnerToast } from 'sonner'

/**
 * Toast notifications via Sonner.
 *
 * Why Sonner instead of Radix Toast:
 *  - Stacking + dismissal animations are excellent out of the box
 *  - Better mobile behavior (swipe-to-dismiss)
 *  - Smaller bundle than Radix Toast + Toast Provider boilerplate
 *  - Single `toast()` function API is intuitive (no need to imperatively wire each toast)
 *
 * Usage in app code:
 *   import { toast } from '@ilmmate/ui'
 *   toast.success('Saqlandi')
 *   toast.error('Xatolik yuz berdi')
 *
 * Mount the <Toaster /> ONCE near the root of each app (e.g. in app/layout.tsx).
 */

export interface ToasterProps {
  /** Position on screen. Defaults to 'top-right' on desktop, 'top-center' on mobile (Sonner auto-handles). */
  position?: 'top-left' | 'top-right' | 'top-center' | 'bottom-left' | 'bottom-right' | 'bottom-center'
  /** Default duration in ms. */
  duration?: number
}

export function Toaster({ position = 'top-center', duration = 4000 }: ToasterProps = {}) {
  return (
    <SonnerToaster
      position={position}
      duration={duration}
      closeButton
      richColors={false}
      visibleToasts={4}
      toastOptions={{
        classNames: {
          toast:
            '!bg-surface-card !border !border-border !text-ink !rounded-[var(--radius)] !shadow-elevated !font-body !p-4',
          title: '!font-medium !text-[14px] !leading-tight',
          description: '!text-[13px] !text-ink-muted !mt-1',
          actionButton:
            '!bg-green-mid !text-cream !rounded-pill !px-3 !py-1 !text-[13px]',
          cancelButton:
            '!bg-transparent !text-ink-muted !rounded-pill !px-3 !py-1 !text-[13px]',
          closeButton:
            '!bg-surface !border-border !text-ink-soft hover:!text-ink',
          // Use background tint on the toast itself, not border vars
          success: '!border-l-4 !border-l-[var(--color-green-mid)]',
          error: '!border-l-4 !border-l-[var(--color-danger)]',
          warning: '!border-l-4 !border-l-[var(--color-orange)]',
          info: '!border-l-4 !border-l-[var(--color-aura-it)]',
        },
      }}
    />
  )
}

// Re-export sonner's toast function directly — keeps the consumer API simple.
export const toast = sonnerToast
