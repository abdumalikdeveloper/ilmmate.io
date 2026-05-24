import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '../lib/cn'
import { uz } from '../i18n/uz'

/**
 * Stepper — progress indicator for multi-step flows.
 *
 * Two visual modes:
 *   - 'dots' (default): minimal — N small circles, filled = completed, ring = current
 *   - 'bar': continuous bar fills as the user progresses (good for VARK 20 steps)
 *
 * Both modes show "X / N" text label below.
 *
 * Auto-switches to 'bar' if total > 10 (too many dots becomes cluttered).
 */

export interface StepperProps extends HTMLAttributes<HTMLDivElement> {
  current: number // 1-indexed
  total: number
  mode?: 'dots' | 'bar' | 'auto'
  /** Hide the text label below. */
  hideLabel?: boolean
}

export const Stepper = forwardRef<HTMLDivElement, StepperProps>(function Stepper(
  { current, total, mode = 'auto', hideLabel, className, ...props },
  ref,
) {
  const resolved = mode === 'auto' ? (total > 10 ? 'bar' : 'dots') : mode
  const clampedCurrent = Math.max(1, Math.min(total, current))
  const percent = ((clampedCurrent - 1) / (total - 1 || 1)) * 100

  const label = uz.stepper.step_of
    .replace('{current}', clampedCurrent.toString())
    .replace('{total}', total.toString())

  return (
    <div
      ref={ref}
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={clampedCurrent}
      aria-label={uz.stepper.aria_label}
      className={cn('flex flex-col gap-2', className)}
      {...props}
    >
      {resolved === 'dots' ? (
        <div className="flex items-center gap-2">
          {Array.from({ length: total }).map((_, idx) => {
            const stepNum = idx + 1
            const status =
              stepNum < clampedCurrent
                ? 'completed'
                : stepNum === clampedCurrent
                  ? 'current'
                  : 'upcoming'
            return (
              <span
                key={stepNum}
                aria-hidden
                className={cn(
                  'h-2 w-2 rounded-full transition-all duration-300',
                  status === 'completed' && 'bg-green-mid',
                  status === 'current' && 'h-2.5 w-2.5 bg-orange shadow-[0_0_0_3px_rgba(255,160,46,0.18)]',
                  status === 'upcoming' && 'bg-border-strong',
                )}
              />
            )
          })}
        </div>
      ) : (
        <div className="relative h-1.5 w-full overflow-hidden rounded-pill bg-surface">
          <div
            className="absolute inset-y-0 left-0 rounded-pill transition-all duration-500 ease-[var(--ease-out)]"
            style={{
              width: `${percent}%`,
              background:
                'linear-gradient(90deg, var(--color-green-mid) 0%, var(--color-orange) 100%)',
            }}
          />
        </div>
      )}

      {!hideLabel ? (
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft tabular-nums">
          {label}
        </p>
      ) : null}
    </div>
  )
})
