import { forwardRef, type HTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../lib/cn'

/**
 * Badge — a small status pill. Used inline next to titles, on cards, in lists.
 *
 *   <Badge tone="premium">ilmmate+</Badge>
 *
 * Tag — visually similar but semantically different: tags are user-applicable
 * labels for filtering/organizing (subjects, topics). Tags are interactive by
 * default (clickable for filter toggles).
 *
 *   <Tag onClick={...}>Matematika</Tag>
 *
 * Keeping them separate components even though they share styling makes intent
 * clear at call sites and lets us evolve them independently.
 */

const badgeVariants = cva(
  [
    'inline-flex items-center gap-1.5 font-body font-medium',
    'rounded-pill border whitespace-nowrap',
    'transition-colors',
  ],
  {
    variants: {
      tone: {
        neutral: 'bg-surface text-ink-muted border-border',
        accent: 'bg-yellow/40 text-ink border-yellow',
        success: 'bg-green-light/30 text-green-deep border-green-light/60',
        warning: 'bg-orange/20 text-ink border-orange/40',
        danger: 'bg-danger/10 text-danger border-danger/30',
        premium: 'bg-ink text-cream border-ink',
        outline: 'bg-transparent text-ink-muted border-border-strong',
      },
      size: {
        sm: 'h-5 px-2 text-[11px]',
        md: 'h-6 px-2.5 text-xs',
      },
    },
    defaultVariants: {
      tone: 'neutral',
      size: 'sm',
    },
  },
)

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  /** Optional leading dot for status indicators (online, processing, etc). */
  dot?: boolean
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { className, tone, size, dot, children, ...props },
  ref,
) {
  return (
    <span ref={ref} className={cn(badgeVariants({ tone, size }), className)} {...props}>
      {dot ? (
        <span
          aria-hidden
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            tone === 'success' && 'bg-green-mid',
            tone === 'warning' && 'bg-orange',
            tone === 'danger' && 'bg-danger',
            tone === 'accent' && 'bg-orange',
            (tone === 'neutral' || tone === 'outline' || !tone) && 'bg-ink-soft',
            tone === 'premium' && 'bg-yellow',
          )}
        />
      ) : null}
      {children}
    </span>
  )
})

// ──────────────────────────────────────────────────────────────
// Tag — interactive, removable variant
// ──────────────────────────────────────────────────────────────

const tagVariants = cva(
  [
    'inline-flex items-center gap-1.5 font-body font-medium',
    'rounded-pill border border-border bg-surface-card',
    'text-xs text-ink-muted',
    'transition-all',
    'data-[active=true]:bg-green-mid data-[active=true]:text-white data-[active=true]:border-green-mid',
  ],
  {
    variants: {
      interactive: {
        true: [
          'cursor-pointer hover:border-border-strong hover:text-ink',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-mid/40',
        ],
        false: '',
      },
      size: {
        sm: 'h-6 px-2.5',
        md: 'h-7 px-3',
      },
    },
    defaultVariants: {
      interactive: false,
      size: 'sm',
    },
  },
)

export interface TagProps
  extends Omit<HTMLAttributes<HTMLButtonElement | HTMLSpanElement>, 'onClick'>,
    VariantProps<typeof tagVariants> {
  active?: boolean
  onClick?: () => void
  /** When provided, renders a × button that calls this on click. */
  onRemove?: () => void
}

export const Tag = forwardRef<HTMLElement, TagProps>(function Tag(
  { className, interactive, size, active, onClick, onRemove, children, ...props },
  ref,
) {
  const isClickable = Boolean(onClick)
  const Element = isClickable ? 'button' : 'span'

  return (
    <Element
      // @ts-expect-error — discriminated element type
      ref={ref}
      type={isClickable ? 'button' : undefined}
      data-active={active || undefined}
      onClick={onClick}
      className={cn(tagVariants({ interactive: isClickable || interactive, size }), className)}
      {...props}
    >
      {children}
      {onRemove ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onRemove()
          }}
          aria-label="Olib tashlash"
          className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-ink/10"
        >
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M6 6l12 12M6 18L18 6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      ) : null}
    </Element>
  )
})
