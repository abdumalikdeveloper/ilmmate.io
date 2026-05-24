import { forwardRef, type HTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../lib/cn'

/**
 * Card — the surface primitive for everything from dashboard tiles to
 * onboarding panels.
 *
 * Variants:
 *   - default: subtle border, soft shadow on hover
 *   - flat: no shadow, just border. Use when nested inside another card.
 *   - elevated: stronger shadow. Hero tiles, modals, important panels.
 *   - interactive: same as default, with cursor + hover transform. Use when
 *                  the whole card is a link or clickable.
 *   - dark-zone: special variant for "Qorong'u hudud" challenge cards.
 *                Inverted palette, slight glow.
 *
 * The semantic sub-components (`CardHeader`, `CardTitle`, `CardDescription`,
 * `CardContent`, `CardFooter`) are composable but optional — you can put any
 * content inside <Card>.
 */

const cardVariants = cva(
  [
    'rounded-[var(--radius)] border border-border bg-surface-card',
    'transition-all duration-[var(--duration)] ease-[var(--ease-out)]',
  ],
  {
    variants: {
      variant: {
        default: 'shadow-soft',
        flat: '',
        elevated: 'shadow-elevated',
        interactive: [
          'shadow-soft cursor-pointer',
          'hover:shadow-elevated hover:-translate-y-0.5 hover:border-border-strong',
          'active:translate-y-0',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-mid/40',
        ],
        'dark-zone': [
          'bg-ink text-cream border-ink-muted',
          'shadow-[0_0_24px_rgba(255,160,46,0.12)]',
        ],
      },
      padding: {
        none: '',
        sm: 'p-4',
        md: 'p-5',
        lg: 'p-7',
      },
    },
    defaultVariants: {
      variant: 'default',
      padding: 'md',
    },
  },
)

export interface CardProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {
  /** Render as a different element. Useful for <article>, <section>, etc. */
  as?: 'div' | 'article' | 'section' | 'aside'
}

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { className, variant, padding, as: As = 'div', ...props },
  ref,
) {
  return (
    <As
      ref={ref as never}
      className={cn(cardVariants({ variant, padding }), className)}
      {...props}
    />
  )
})

// ─── Semantic sub-components ─────────────────────────────────

export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function CardHeader({ className, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn('flex flex-col gap-1.5 mb-4', className)}
        {...props}
      />
    )
  },
)

export const CardTitle = forwardRef<HTMLHeadingElement, HTMLAttributes<HTMLHeadingElement>>(
  function CardTitle({ className, ...props }, ref) {
    return (
      <h3
        ref={ref}
        className={cn(
          'font-display text-[20px] leading-tight tracking-tight text-ink',
          className,
        )}
        {...props}
      />
    )
  },
)

export const CardDescription = forwardRef<
  HTMLParagraphElement,
  HTMLAttributes<HTMLParagraphElement>
>(function CardDescription({ className, ...props }, ref) {
  return (
    <p
      ref={ref}
      className={cn('text-sm text-ink-muted leading-relaxed', className)}
      {...props}
    />
  )
})

export const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function CardContent({ className, ...props }, ref) {
    return <div ref={ref} className={cn('text-sm text-ink', className)} {...props} />
  },
)

export const CardFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function CardFooter({ className, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn(
          'mt-5 pt-4 border-t border-border flex items-center justify-between gap-3',
          className,
        )}
        {...props}
      />
    )
  },
)
