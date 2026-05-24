'use client'

import {
  forwardRef,
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../lib/cn'
import { uz } from '../i18n/uz'

/**
 * Form field primitives — `Input`, `Textarea`.
 *
 * Both share a common visual shell (label, hint, error, decorations) provided
 * by an internal <Field> wrapper. This avoids duplicating accessibility wiring
 * (aria-describedby, aria-invalid, label htmlFor) across two components.
 *
 * Uzbek considerations: input labels often run long, so the label can wrap
 * gracefully. Required/optional indicators use Uzbek "Majburiy" / "Ixtiyoriy"
 * rather than asterisks, which read more clearly in mixed scripts.
 */

const fieldShellVariants = cva(
  [
    'w-full font-body text-ink placeholder:text-ink-soft',
    'bg-surface-card border transition-colors',
    'focus:outline-none focus:ring-2 focus:ring-green-mid/30 focus:border-green-mid',
    'disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-surface',
    'data-[invalid=true]:border-danger data-[invalid=true]:focus:ring-danger/30',
  ],
  {
    variants: {
      size: {
        sm: 'text-[13px] h-9 px-3 rounded-sm',
        md: 'text-sm h-11 px-3.5 rounded-sm',
        lg: 'text-base h-12 px-4 rounded',
      },
    },
    defaultVariants: { size: 'md' },
  },
)

type FieldShellVariants = VariantProps<typeof fieldShellVariants>

interface FieldChromeProps {
  id: string
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  required?: boolean
  optionalLabel?: boolean
  className?: string
  children: ReactNode
}

/**
 * Shared chrome — label above, hint/error below.
 * Internal only; not exported.
 */
function FieldChrome({
  id,
  label,
  hint,
  error,
  required,
  optionalLabel,
  className,
  children,
}: FieldChromeProps) {
  const describedByIds: string[] = []
  if (hint) describedByIds.push(`${id}-hint`)
  if (error) describedByIds.push(`${id}-error`)

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label ? (
        <label
          htmlFor={id}
          className="flex items-baseline justify-between gap-2 text-sm font-medium text-ink"
        >
          <span>{label}</span>
          {required ? (
            <span className="text-[11px] font-normal text-ink-soft">{uz.input.required}</span>
          ) : optionalLabel ? (
            <span className="text-[11px] font-normal text-ink-soft">{uz.input.optional}</span>
          ) : null}
        </label>
      ) : null}

      {/* Pass aria-describedby down via cloning would be cleaner, but render-prop is simplest */}
      <div data-describedby={describedByIds.join(' ') || undefined}>{children}</div>

      {hint && !error ? (
        <p id={`${id}-hint`} className="text-[13px] text-ink-soft">
          {hint}
        </p>
      ) : null}

      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-[13px] text-danger"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}

// ──────────────────────────────────────────────────────────────
// Input
// ──────────────────────────────────────────────────────────────

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>,
    FieldShellVariants {
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  /** Show "Ixtiyoriy" label when field is optional. */
  optionalLabel?: boolean
  /** Container className (applied to the wrapper, not the input). */
  containerClassName?: string
  /** Element shown inside the input on the left (e.g. icon). */
  leadingAdornment?: ReactNode
  /** Element shown inside the input on the right (e.g. icon). */
  trailingAdornment?: ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    id: providedId,
    label,
    hint,
    error,
    required,
    optionalLabel,
    size,
    className,
    containerClassName,
    leadingAdornment,
    trailingAdornment,
    type = 'text',
    ...props
  },
  ref,
) {
  const generatedId = useId()
  const id = providedId ?? generatedId
  const isInvalid = Boolean(error)

  // Password reveal handling — built-in for `type="password"`
  const [revealed, setRevealed] = useState(false)
  const isPassword = type === 'password'
  const effectiveType = isPassword && revealed ? 'text' : type

  const hasAdornments = Boolean(leadingAdornment || trailingAdornment || isPassword)

  const input = (
    <input
      ref={ref}
      id={id}
      type={effectiveType}
      required={required}
      aria-invalid={isInvalid || undefined}
      aria-describedby={
        [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
      }
      data-invalid={isInvalid || undefined}
      className={cn(
        fieldShellVariants({ size }),
        leadingAdornment && 'pl-10',
        (trailingAdornment || isPassword) && 'pr-10',
        className,
      )}
      {...props}
    />
  )

  return (
    <FieldChrome
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      optionalLabel={optionalLabel}
      className={containerClassName}
    >
      {hasAdornments ? (
        <div className="relative">
          {leadingAdornment ? (
            <span
              aria-hidden
              className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft pointer-events-none"
            >
              {leadingAdornment}
            </span>
          ) : null}

          {input}

          {trailingAdornment && !isPassword ? (
            <span
              aria-hidden
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft pointer-events-none"
            >
              {trailingAdornment}
            </span>
          ) : null}

          {isPassword ? (
            <button
              type="button"
              onClick={() => setRevealed((r) => !r)}
              aria-label={revealed ? uz.input.hide_password : uz.input.show_password}
              className={cn(
                'absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 rounded-sm',
                'inline-flex items-center justify-center text-ink-soft',
                'hover:bg-surface hover:text-ink transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-mid/40',
              )}
            >
              {revealed ? <EyeOffGlyph /> : <EyeGlyph />}
            </button>
          ) : null}
        </div>
      ) : (
        input
      )}
    </FieldChrome>
  )
})

// ──────────────────────────────────────────────────────────────
// Textarea
// ──────────────────────────────────────────────────────────────

export interface TextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'size'> {
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  optionalLabel?: boolean
  containerClassName?: string
  /** Number of rows before scroll. Defaults to 4. */
  rows?: number
  /** Show a character counter under the field. Requires maxLength. */
  showCounter?: boolean
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  {
    id: providedId,
    label,
    hint,
    error,
    required,
    optionalLabel,
    className,
    containerClassName,
    rows = 4,
    showCounter,
    maxLength,
    value,
    defaultValue,
    onChange,
    ...props
  },
  ref,
) {
  const generatedId = useId()
  const id = providedId ?? generatedId
  const isInvalid = Boolean(error)

  // Controlled vs. uncontrolled — track length locally for counter when uncontrolled
  const [length, setLength] = useState(
    typeof value === 'string'
      ? value.length
      : typeof defaultValue === 'string'
        ? defaultValue.length
        : 0,
  )

  return (
    <FieldChrome
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      optionalLabel={optionalLabel}
      className={containerClassName}
    >
      <textarea
        ref={ref}
        id={id}
        rows={rows}
        required={required}
        maxLength={maxLength}
        value={value}
        defaultValue={defaultValue}
        onChange={(e) => {
          setLength(e.target.value.length)
          onChange?.(e)
        }}
        aria-invalid={isInvalid || undefined}
        aria-describedby={
          [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
        }
        data-invalid={isInvalid || undefined}
        className={cn(
          // Reuse the same visual shell as Input but allow flex height
          'w-full font-body text-sm text-ink placeholder:text-ink-soft',
          'bg-surface-card border border-border rounded-sm',
          'px-3.5 py-3 transition-colors resize-y min-h-[100px]',
          'focus:outline-none focus:ring-2 focus:ring-green-mid/30 focus:border-green-mid',
          'disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-surface',
          'data-[invalid=true]:border-danger data-[invalid=true]:focus:ring-danger/30',
          className,
        )}
        {...props}
      />
      {showCounter && maxLength ? (
        <p className="text-right text-[11px] text-ink-soft tabular-nums">
          {length} / {maxLength}
        </p>
      ) : null}
    </FieldChrome>
  )
})

// ──────────────────────────────────────────────────────────────
// Internal: tiny eye glyphs for password reveal
// (Avoiding lucide dependency at the primitive level)
// ──────────────────────────────────────────────────────────────

function EyeGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

function EyeOffGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M3 3l18 18M10.5 6.2A9 9 0 0 1 12 6c6.5 0 10 7 10 7a18 18 0 0 1-3.2 4M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7c1.7 0 3.2-.4 4.5-1M9.9 10a3 3 0 0 0 4.2 4.2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
