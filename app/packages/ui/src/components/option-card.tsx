'use client'

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { Check } from 'lucide-react'

/**
 * OptionCard — large, tap-friendly answer card for surveys and multi-choice
 * flows (VARK questions, subject selection, etc.).
 *
 * Behavior:
 *   - Acts as a button (renders <button> by default)
 *   - When selected, shows a check mark in the corner + bright border
 *   - Supports both single-select and multi-select contexts (parent manages state)
 *   - Hover: subtle lift + border darkens
 *   - Long body text wraps naturally
 *
 * Variant:
 *   - 'default': cream-on-surface card
 *   - 'glow': adds a soft aura around selected state (for the final "result" reveal)
 */

export interface OptionCardProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean
  /** Optional letter label in the corner (e.g. "A", "B", "V") */
  letter?: string
  /** Optional icon shown beside the label */
  icon?: ReactNode
  variant?: 'default' | 'glow'
}

export const OptionCard = forwardRef<HTMLButtonElement, OptionCardProps>(
  function OptionCard(
    { selected, letter, icon, variant = 'default', className, children, ...props },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type="button"
        role="checkbox"
        aria-checked={selected}
        className={cn(
          'group relative flex w-full items-start gap-4 rounded-[var(--radius)]',
          'border bg-surface-card p-5 text-left',
          'transition-all duration-200 ease-[var(--ease-out)]',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-mid/40 focus-visible:ring-offset-2 focus-visible:ring-offset-cream',
          'cursor-pointer',
          // Default state
          !selected && 'border-border hover:border-border-strong hover:shadow-soft hover:-translate-y-0.5',
          // Selected state
          selected && 'border-green-mid bg-yellow/15',
          // Glow variant — selected adds aura
          selected && variant === 'glow' && 'shadow-[0_0_0_4px_rgba(70,132,50,0.10),0_8px_24px_rgba(70,132,50,0.12)]',
          className,
        )}
        {...props}
      >
        {/* Optional letter/icon */}
        {letter || icon ? (
          <span
            aria-hidden
            className={cn(
              'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
              'font-display text-[16px] transition-colors',
              selected
                ? 'bg-green-mid text-cream'
                : 'bg-surface text-ink-muted group-hover:bg-yellow/30 group-hover:text-ink',
            )}
          >
            {letter ?? icon}
          </span>
        ) : null}

        {/* Body content */}
        <span
          className={cn(
            'flex-1 pt-1 text-[15px] leading-[1.55]',
            selected ? 'text-ink' : 'text-ink-muted',
          )}
        >
          {children}
        </span>

        {/* Selected indicator — check mark in corner */}
        <span
          aria-hidden
          className={cn(
            'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full',
            'transition-all duration-200',
            selected
              ? 'bg-green-mid text-cream opacity-100 scale-100'
              : 'border border-border bg-surface-card opacity-50 scale-90',
          )}
        >
          {selected ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
        </span>
      </button>
    )
  },
)
