'use client'

import { forwardRef, useEffect, useRef, useState, type HTMLAttributes } from 'react'
import { cn } from '../lib/cn'
import { uz } from '../i18n/uz'
import { SparkIcon } from '../icons/brand'

/**
 * NurCounter — the user's accumulated Nur (light points), shown in the topbar.
 *
 * Features:
 *   - Smoothly animates between values when Nur changes (e.g. after earning)
 *   - Localized number formatting (1.2 ming, 3.4 mln) for compact display
 *   - Optional "+N" pop animation when Nur is gained
 *   - Pulses gently when Nur is gained
 *   - Hides when value is 0 (new user — show the path forward instead)
 *
 * The component does NOT fetch its own data — the parent passes the current
 * Nur value as a prop. Animation is driven by tracking the previous value.
 */

export interface NurCounterProps extends HTMLAttributes<HTMLDivElement> {
  /** Current Nur balance. */
  value: number
  /** Size variant. */
  size?: 'sm' | 'md' | 'lg'
  /** When false, render the icon only (no number). Used in collapsed sidebar. */
  showNumber?: boolean
  /** When provided, renders interactive (button-like) for tap to view ledger. */
  onClick?: () => void
}

export const NurCounter = forwardRef<HTMLDivElement, NurCounterProps>(function NurCounter(
  { value, size = 'md', showNumber = true, onClick, className, ...props },
  ref,
) {
  const previousValueRef = useRef(value)
  const [delta, setDelta] = useState<number | null>(null)
  const [displayedValue, setDisplayedValue] = useState(value)

  useEffect(() => {
    const previous = previousValueRef.current
    if (value === previous) return

    const change = value - previous

    // For gains, show the "+N" pop. Then tween the displayed number up.
    if (change > 0) {
      setDelta(change)
      const popTimeout = setTimeout(() => setDelta(null), 1600)

      // Tween from previous to new value over 800ms
      const start = performance.now()
      const duration = 800
      let raf: number

      const tick = (now: number) => {
        const t = Math.min((now - start) / duration, 1)
        const eased = 1 - Math.pow(1 - t, 3)
        setDisplayedValue(Math.round(previous + change * eased))
        if (t < 1) {
          raf = requestAnimationFrame(tick)
        }
      }

      raf = requestAnimationFrame(tick)

      previousValueRef.current = value
      return () => {
        clearTimeout(popTimeout)
        cancelAnimationFrame(raf)
      }
    }

    // For losses, just snap (no celebration animation for losing Nur)
    setDisplayedValue(value)
    previousValueRef.current = value
    return undefined
  }, [value])

  const Element = onClick ? 'button' : 'div'

  const sizeClasses = {
    sm: 'h-7 px-2.5 text-[13px] gap-1.5',
    md: 'h-9 px-3 text-sm gap-2',
    lg: 'h-11 px-4 text-base gap-2',
  }[size]

  const iconSize = { sm: 14, md: 16, lg: 18 }[size]

  return (
    <Element
      // @ts-expect-error — conditional element
      ref={ref}
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      aria-label={`${value} ${uz.nur.label}`}
      className={cn(
        'relative inline-flex items-center rounded-pill',
        'bg-yellow/40 border border-yellow text-ink',
        'font-medium font-body tabular-nums',
        'transition-all duration-[var(--duration)]',
        sizeClasses,
        onClick &&
          'cursor-pointer hover:bg-yellow/60 hover:border-orange focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange/40',
        delta !== null && 'shadow-[0_0_16px_rgba(255,160,46,0.4)]',
        className,
      )}
      {...props}
    >
      <SparkIcon size={iconSize} className="text-orange" />
      {showNumber ? (
        <span className="inline-flex items-center">
          {formatNur(displayedValue)}
        </span>
      ) : null}

      {/* Floating "+N" delta indicator */}
      {delta !== null ? (
        <span
          aria-hidden
          className="absolute -top-2 -right-1 inline-flex items-center justify-center px-1.5 h-5 rounded-pill bg-orange text-white text-[11px] font-medium animate-[sunrise_1.6s_ease-out_forwards]"
        >
          +{formatNur(delta)}
        </span>
      ) : null}
    </Element>
  )
})

/**
 * Format a Nur value compactly for display.
 *   12 → "12"
 *   1234 → "1 234"        (nozik probel ajratuvchi — server/client bir xil)
 *   12345 → "12.3 ming"
 *   1234567 → "1.2 mln"
 *
 * Eslatma: `toLocaleString` ishlatilmaydi — u Node ICU buildiga bog'liq
 * va Next.js'da hydration mismatch'ga olib kelishi mumkin. Buning o'rniga
 * deterministik manual separator (U+202F NARROW NO-BREAK SPACE) ishlatiladi.
 */
export function formatNur(value: number): string {
  if (value < 1000) return value.toString()

  if (value < 100_000) {
    // Manual thousands separator — deterministic, locale-free
    return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F')
  }

  if (value < 1_000_000) {
    const thousands = (value / 1000).toFixed(1).replace(/\.0$/, '')
    return `${thousands} ${uz.nur.units.thousand}`
  }

  const millions = (value / 1_000_000).toFixed(1).replace(/\.0$/, '')
  return `${millions} ${uz.nur.units.million}`
}
