'use client'

import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { auraColorVar, type Aura } from '../lib/aura'

/**
 * AuraRing — the signature visual element of the Nur (light) system.
 *
 * Renders a glowing ring whose color reflects the user's primary subject and
 * whose intensity reflects their accumulated Nur. The ring is purely cosmetic
 * — it does not contain content semantics. Children are rendered inside it.
 *
 * Used by:
 *   - Avatar with `aura={...}` prop (passes through)
 *   - Profile page hero
 *   - Achievement unlock animations
 *   - Standalone identity indicators in the topbar
 *
 * Intensity (0–1) is set by the parent based on:
 *   - Current streak (longer streak = brighter)
 *   - Nur balance (more Nur = brighter, with caps)
 *   - Whether user is actively in a study session
 *
 * When intensity = 0, the ring is rendered as a thin static line (the user
 * hasn't earned an aura yet). At intensity = 1, the ring is animated, glowing,
 * and rotating subtly.
 */

export interface AuraRingProps extends HTMLAttributes<HTMLDivElement> {
  /** The aura color to use. Tied to user's primary subject area. */
  aura: Aura
  /** Pixel size of the entire ring (including padding around children). */
  size?: number
  /** Ring thickness in pixels. */
  thickness?: number
  /** Glow intensity 0–1. 0 = static thin line, 1 = full animated glow. */
  intensity?: number
  /** Whether to animate the ring (rotation + pulse). Honors prefers-reduced-motion. */
  animated?: boolean
  /** Whether the ring is "at risk" (streak about to break). Shifts to warm dim. */
  atRisk?: boolean
  /** Optional content rendered inside the ring (typically Avatar). */
  children?: ReactNode
}

export const AuraRing = forwardRef<HTMLDivElement, AuraRingProps>(function AuraRing(
  {
    aura,
    size = 56,
    thickness = 2,
    intensity = 0.8,
    animated = true,
    atRisk = false,
    className,
    children,
    style,
    ...props
  },
  ref,
) {
  const color = auraColorVar(aura)
  // Padding inside the ring so children don't touch the stroke
  const innerSize = size - thickness * 2 - 4

  // Intensity drives opacity and shadow strength
  const ringOpacity = atRisk ? 0.4 : 0.5 + intensity * 0.5
  const glowOpacity = atRisk ? 0.15 : intensity * 0.4

  return (
    <div
      ref={ref}
      className={cn('relative inline-flex items-center justify-center', className)}
      style={{
        width: size,
        height: size,
        ...style,
      }}
      {...props}
    >
      {/* Outer glow — sits behind everything */}
      <span
        aria-hidden
        className="absolute inset-0 rounded-full pointer-events-none"
        style={{
          boxShadow: `0 0 ${size * 0.4}px ${color}, 0 0 ${size * 0.2}px ${color}`,
          opacity: glowOpacity,
          filter: 'blur(2px)',
        }}
      />

      {/* The ring itself — rendered as SVG so we can stroke-dasharray it for the "fading" effect */}
      <svg
        aria-hidden
        viewBox={`0 0 ${size} ${size}`}
        width={size}
        height={size}
        className={cn(
          'absolute inset-0 pointer-events-none',
          animated && intensity > 0.1 && 'motion-safe:animate-[aura-rotate_18s_linear_infinite]',
        )}
        style={{ overflow: 'visible' }}
      >
        <defs>
          <linearGradient id={`aura-grad-${aura}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity={ringOpacity} />
            <stop offset="100%" stopColor={color} stopOpacity={ringOpacity * 0.4} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={size / 2 - thickness}
          fill="none"
          stroke={`url(#aura-grad-${aura})`}
          strokeWidth={thickness}
          strokeLinecap="round"
          // The dash pattern creates the "broken ring" look that says "energy"
          strokeDasharray={`${size * 1.5} ${size * 0.3}`}
        />
      </svg>

      {/* At-risk indicator dot — small warm pulse on the bottom-right */}
      {atRisk ? (
        <span
          aria-hidden
          className="absolute right-0 bottom-0 h-2 w-2 rounded-full bg-orange animate-pulse"
          style={{ boxShadow: '0 0 8px var(--color-orange)' }}
        />
      ) : null}

      {/* Inner content slot */}
      {children ? (
        <div
          className="rounded-full overflow-hidden inline-flex items-center justify-center"
          style={{ width: innerSize, height: innerSize }}
        >
          {children}
        </div>
      ) : null}
    </div>
  )
})
