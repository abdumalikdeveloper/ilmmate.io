'use client'

/**
 * LoadingState — a calm rotating spinner with a context label.
 *
 * Used anywhere the app waits, so users always know what's loading instead of
 * staring at a blank screen. Pass a `label` describing what's happening
 * ("Materiallar yuklanmoqda…", "AI o'ylayapti…").
 *
 * Variants:
 *   - default: centered spinner + label (for page/section waits)
 *   - inline: small spinner + label on one line (for buttons, rows)
 */

export function LoadingState({
  label = 'Yuklanmoqda…',
  size = 'md',
  className = '',
}: {
  label?: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const spinnerClass =
    size === 'sm'
      ? 'ilmmate-spinner ilmmate-spinner--sm'
      : size === 'lg'
        ? 'ilmmate-spinner ilmmate-spinner--lg'
        : 'ilmmate-spinner'

  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 py-10 ${className}`}
      role="status"
      aria-live="polite"
    >
      <div className={spinnerClass} />
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
        {label}
      </p>
    </div>
  )
}

/** Inline variant — small spinner + label on one line. */
export function LoadingInline({
  label = 'Yuklanmoqda…',
  className = '',
}: {
  label?: string
  className?: string
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 ${className}`}
      role="status"
      aria-live="polite"
    >
      <span className="ilmmate-spinner ilmmate-spinner--sm" />
      <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
        {label}
      </span>
    </span>
  )
}

/** Dot-trio loader — for chat/AI "thinking" states. */
export function LoadingDots({ className = '' }: { className?: string }) {
  return (
    <span className={`ilmmate-dots ${className}`} role="status" aria-label="Yuklanmoqda">
      <span />
      <span />
      <span />
    </span>
  )
}
