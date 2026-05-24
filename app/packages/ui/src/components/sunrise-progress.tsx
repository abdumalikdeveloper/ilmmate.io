'use client'

import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '../lib/cn'
import { uz } from '../i18n/uz'

/**
 * SunriseProgress — the signature progress component for ilmmate.
 *
 * Instead of a flat horizontal bar, this renders a horizon arc with a sun
 * that rises as progress increases. At 0% the scene is dim (just horizon).
 * At 50% the sun is at the horizon. At 100% the sun is fully risen and the
 * sky is bright. The shift from dim to bright IS the reward — students see
 * the screen visually warm up as they complete a session.
 *
 * Used for:
 *   - Lesson/quiz completion (large variant on the result screen)
 *   - Document processing pipeline (medium, in the upload UI)
 *   - Daily goal indicator on the dashboard (small)
 *   - Onboarding flow steps
 *
 * Modes:
 *   - "horizon" (default): the full sunrise scene
 *   - "linear": classic horizontal bar with sun glyph at the leading edge
 *   - "minimal": just the sun, growing as % grows (for tight spaces)
 */

export interface SunriseProgressProps extends HTMLAttributes<HTMLDivElement> {
  /** Progress 0–100. Out-of-range values are clamped. */
  value: number
  /** Visual mode. */
  mode?: 'horizon' | 'linear' | 'minimal'
  /** Height in pixels (only respected for horizon and linear). */
  height?: number
  /** Optional label shown below the bar. */
  label?: string
  /** Hide the percentage number on horizon/linear modes. */
  hideValue?: boolean
}

export const SunriseProgress = forwardRef<HTMLDivElement, SunriseProgressProps>(
  function SunriseProgress(
    { value, mode = 'horizon', height = 80, label, hideValue, className, ...props },
    ref,
  ) {
    const clamped = Math.max(0, Math.min(100, value))
    const t = clamped / 100

    // Phase labels for screen readers / context
    const phaseLabel =
      clamped <= 0
        ? uz.sunrise.starting
        : clamped >= 100
          ? uz.sunrise.complete
          : clamped >= 80
            ? uz.sunrise.almost_done
            : uz.sunrise.in_progress

    if (mode === 'minimal') {
      // Just the sun growing — useful for compact contexts
      const sunSize = 12 + t * 16 // 12px → 28px

      return (
        <div
          ref={ref}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={clamped}
          aria-label={uz.sunrise.aria_label.replace('{percent}', clamped.toFixed(0))}
          className={cn('inline-flex items-center justify-center', className)}
          style={{ width: 32, height: 32 }}
          {...props}
        >
          <span
            aria-hidden
            className="rounded-full transition-all duration-500 ease-[var(--ease-out)]"
            style={{
              width: sunSize,
              height: sunSize,
              background: `radial-gradient(circle at 30% 30%, var(--color-yellow), var(--color-orange))`,
              boxShadow: `0 0 ${8 + t * 16}px var(--color-orange)`,
              opacity: 0.4 + t * 0.6,
            }}
          />
        </div>
      )
    }

    if (mode === 'linear') {
      return (
        <div
          ref={ref}
          className={cn('w-full flex flex-col gap-1.5', className)}
          {...props}
        >
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={clamped}
            aria-label={uz.sunrise.aria_label.replace('{percent}', clamped.toFixed(0))}
            className="relative w-full overflow-hidden rounded-pill bg-surface"
            style={{ height: 10 }}
          >
            {/* Fill */}
            <div
              className="h-full rounded-pill transition-all duration-500 ease-[var(--ease-out)]"
              style={{
                width: `${clamped}%`,
                background:
                  'linear-gradient(90deg, var(--color-yellow) 0%, var(--color-orange) 100%)',
                boxShadow: '0 0 12px rgba(255, 160, 46, 0.4)',
              }}
            />
            {/* Sun glyph at the leading edge — sits on top of the fill */}
            {clamped > 0 ? (
              <span
                aria-hidden
                className="absolute top-1/2 -translate-y-1/2 rounded-full transition-all duration-500 ease-[var(--ease-out)]"
                style={{
                  left: `calc(${clamped}% - 8px)`,
                  width: 16,
                  height: 16,
                  background: 'radial-gradient(circle at 30% 30%, #FFF8C0, var(--color-orange))',
                  boxShadow: '0 0 16px var(--color-orange)',
                }}
              />
            ) : null}
          </div>
          {(label || !hideValue) && (
            <div className="flex items-baseline justify-between text-[12px] text-ink-soft">
              <span>{label ?? phaseLabel}</span>
              {!hideValue ? (
                <span className="tabular-nums">{clamped.toFixed(0)}%</span>
              ) : null}
            </div>
          )}
        </div>
      )
    }

    // Default: horizon mode
    // Sun rises along an arc from below the horizon (start) to high in the sky (end)
    // SVG approach gives us precise control over the arc geometry
    const width = 280 // viewBox width; aspect-ratio scales it
    const horizonY = height * 0.6 // horizon line
    const sunRadius = height * 0.18

    // Sun position: x along the width, y rising
    const sunX = width * 0.18 + t * width * 0.64
    const arcHeight = horizonY - height * 0.18
    // y goes from below horizon (horizon + r) up to high (horizon - arcHeight)
    const sunY = horizonY + sunRadius - t * (arcHeight + sunRadius)

    // Sky color shifts with progress — dim cool gray → warm cream → bright yellow tint
    const skyTop = interpolateColor('#E8E5D6', '#FFF8C0', t)
    const skyBottom = interpolateColor('#F0EDE0', '#FFE680', t)

    return (
      <div
        ref={ref}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        aria-label={uz.sunrise.aria_label.replace('{percent}', clamped.toFixed(0))}
        className={cn('w-full flex flex-col gap-2', className)}
        {...props}
      >
        <div
          className="relative w-full overflow-hidden rounded-[var(--radius)] border border-border"
          style={{ aspectRatio: `${width} / ${height}` }}
        >
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="absolute inset-0 w-full h-full"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="sky-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={skyTop} />
                <stop offset="100%" stopColor={skyBottom} />
              </linearGradient>

              <radialGradient id="sun-glow">
                <stop offset="0%" stopColor="#FFF8C0" stopOpacity="1" />
                <stop offset="60%" stopColor="var(--color-orange)" stopOpacity="0.8" />
                <stop offset="100%" stopColor="var(--color-orange)" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Sky */}
            <rect width={width} height={horizonY} fill="url(#sky-grad)" />

            {/* Ground */}
            <rect
              y={horizonY}
              width={width}
              height={height - horizonY}
              fill="var(--color-ink)"
              opacity={0.85 - t * 0.4}
            />

            {/* Horizon line */}
            <line
              x1={0}
              y1={horizonY}
              x2={width}
              y2={horizonY}
              stroke="var(--color-ink)"
              strokeOpacity={0.4}
              strokeWidth={1}
            />

            {/* Sun glow (large soft circle behind sun) */}
            {t > 0 ? (
              <circle
                cx={sunX}
                cy={sunY}
                r={sunRadius * 3}
                fill="url(#sun-glow)"
                opacity={0.4 + t * 0.6}
              />
            ) : null}

            {/* Sun body */}
            {t > 0 ? (
              <circle
                cx={sunX}
                cy={sunY}
                r={sunRadius}
                fill="var(--color-orange)"
                style={{
                  filter: `drop-shadow(0 0 ${sunRadius}px var(--color-orange))`,
                }}
              />
            ) : null}

            {/* Sun bright spot for dimensionality */}
            {t > 0 ? (
              <circle
                cx={sunX - sunRadius * 0.25}
                cy={sunY - sunRadius * 0.25}
                r={sunRadius * 0.4}
                fill="#FFF8C0"
                opacity={0.7}
              />
            ) : null}
          </svg>
        </div>

        {(label || !hideValue) && (
          <div className="flex items-baseline justify-between text-[13px] text-ink-muted">
            <span className="font-medium">{label ?? phaseLabel}</span>
            {!hideValue ? (
              <span className="tabular-nums font-mono text-ink">{clamped.toFixed(0)}%</span>
            ) : null}
          </div>
        )}
      </div>
    )
  },
)

/**
 * Linearly interpolate between two hex colors.
 * Small utility kept inline — no need to expose externally.
 */
function interpolateColor(from: string, to: string, t: number): string {
  const fromRgb = hexToRgb(from)
  const toRgb = hexToRgb(to)
  const r = Math.round(fromRgb.r + (toRgb.r - fromRgb.r) * t)
  const g = Math.round(fromRgb.g + (toRgb.g - fromRgb.g) * t)
  const b = Math.round(fromRgb.b + (toRgb.b - fromRgb.b) * t)
  return `rgb(${r}, ${g}, ${b})`
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '')
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  }
}
