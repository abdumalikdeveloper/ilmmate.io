'use client'

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../lib/cn'
import { uz } from '../i18n/uz'

/**
 * Button — the primary interactive primitive.
 *
 * Variants:
 *   - primary: green-mid background, white text. The CTA in any flow.
 *   - ghost: transparent with bordered hover. Secondary actions.
 *   - quiet: text-only with hover background. Inline/tertiary actions.
 *   - destructive: danger color. Delete, leave, etc.
 *   - icon: square, icon-only.
 *
 * Sizes:
 *   - sm: compact rows, dense UI
 *   - md: default
 *   - lg: hero CTAs, landing
 *
 * Loading: when true, button is disabled, label fades, and a spinner appears.
 * Pass `loadingLabel` to announce a custom Uzbek phrase to screen readers.
 */

export const buttonVariants = cva(
  // base — applies to every variant
  [
    'inline-flex items-center justify-center gap-2',
    'font-body font-medium tracking-tight',
    'transition-all duration-[var(--duration)] ease-[var(--ease-out)]',
    'disabled:cursor-not-allowed disabled:opacity-50',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-mid focus-visible:ring-offset-2 focus-visible:ring-offset-cream',
    'select-none whitespace-nowrap',
    'relative overflow-hidden',
  ],
  {
    variants: {
      variant: {
        primary: [
          'bg-green-mid text-white',
          'hover:bg-green-deep hover:-translate-y-px',
          'active:translate-y-0 active:bg-green-deep',
          'shadow-soft hover:shadow-elevated',
        ],
        ghost: [
          'bg-transparent text-ink',
          'border border-border-strong',
          'hover:bg-surface hover:border-green-mid',
        ],
        quiet: [
          'bg-transparent text-ink-muted',
          'hover:bg-surface hover:text-ink',
        ],
        destructive: [
          'bg-danger text-white',
          'hover:opacity-90 hover:-translate-y-px',
          'active:translate-y-0',
          'shadow-soft',
        ],
        icon: [
          'bg-transparent text-ink-muted',
          'border border-border',
          'hover:bg-surface hover:text-ink hover:border-border-strong',
          'aspect-square',
        ],
      },
      size: {
        sm: 'h-8 px-3 text-[13px] rounded-pill',
        md: 'h-10 px-5 text-sm rounded-pill',
        lg: 'h-12 px-7 text-base rounded-pill',
      },
    },
    compoundVariants: [
      // icon variant overrides padding to be square
      { variant: 'icon', size: 'sm', class: 'w-8 px-0' },
      { variant: 'icon', size: 'md', class: 'w-10 px-0' },
      { variant: 'icon', size: 'lg', class: 'w-12 px-0' },
    ],
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
)

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /**
   * When true, the button is disabled and a spinner is shown.
   * Use for async actions to prevent double-submit.
   */
  loading?: boolean

  /**
   * Optional spoken label announced when loading=true.
   * Defaults to the Uzbek "Yuklanmoqda" string.
   */
  loadingLabel?: string

  /** Slot for an icon shown before the label. */
  leadingIcon?: ReactNode

  /** Slot for an icon shown after the label. */
  trailingIcon?: ReactNode
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant,
    size,
    loading = false,
    loadingLabel,
    leadingIcon,
    trailingIcon,
    disabled,
    children,
    type = 'button',
    ...props
  },
  ref,
) {
  const isDisabled = disabled || loading
  const ariaLabel = loading ? loadingLabel ?? uz.button.loading : undefined

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading}
      aria-label={ariaLabel}
      data-loading={loading || undefined}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {/* Content fades when loading so layout stays stable */}
      <span
        className={cn(
          'inline-flex items-center gap-2 transition-opacity duration-[var(--duration-fast)]',
          loading && 'opacity-0',
        )}
      >
        {leadingIcon ? <span className="inline-flex shrink-0">{leadingIcon}</span> : null}
        {children}
        {trailingIcon ? <span className="inline-flex shrink-0">{trailingIcon}</span> : null}
      </span>

      {loading ? (
        <span className="absolute inset-0 inline-flex items-center justify-center">
          <ButtonSpinner />
        </span>
      ) : null}
    </button>
  )
})

/**
 * Sub-component: the dotted ring spinner.
 * Three dots that pulse in sequence — quieter than a spinning circle and
 * thematically tied to the "Nur" point-of-light system.
 */
function ButtonSpinner() {
  return (
    <span
      role="status"
      aria-hidden="true"
      className="inline-flex items-center gap-1"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-30 animate-[pulse_1.2s_ease-in-out_infinite]" />
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-30 animate-[pulse_1.2s_ease-in-out_infinite_200ms]" />
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-30 animate-[pulse_1.2s_ease-in-out_infinite_400ms]" />
    </span>
  )
}
