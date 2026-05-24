'use client'

/**
 * RatingStars — 5-yulduzli baho komponenti.
 *
 * Two modes:
 *   - readonly: just displays N stars filled out of 5
 *   - interactive: clickable, calls onChange
 *
 * Visuals:
 *   - Filled: orange (★)
 *   - Empty: ink-soft (☆)
 *   - Hover: highlights left-to-right when interactive
 */

import { useState } from 'react'

type Props = {
  value: number // 0-5
  onChange?: (value: number) => void
  size?: 'sm' | 'md' | 'lg'
  showValue?: boolean
}

const SIZE_PX = { sm: 14, md: 18, lg: 24 }

export function RatingStars({
  value,
  onChange,
  size = 'md',
  showValue = false,
}: Props) {
  const interactive = typeof onChange === 'function'
  const [hover, setHover] = useState<number | null>(null)
  const display = hover ?? value
  const px = SIZE_PX[size]

  const stars = [1, 2, 3, 4, 5].map((s) => {
    const filled = s <= display
    return (
      <button
        key={s}
        type="button"
        disabled={!interactive}
        onClick={() => interactive && onChange?.(s)}
        onMouseEnter={() => interactive && setHover(s)}
        onMouseLeave={() => interactive && setHover(null)}
        className={[
          'inline-flex items-center justify-center leading-none transition-transform',
          interactive ? 'cursor-pointer hover:scale-110' : 'cursor-default',
        ].join(' ')}
        style={{
          fontSize: px,
          color: filled ? 'var(--color-orange)' : 'var(--color-ink-soft)',
        }}
        aria-label={`${s} yulduz`}
      >
        {filled ? '★' : '☆'}
      </button>
    )
  })

  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-flex gap-0.5">{stars}</span>
      {showValue && value > 0 ? (
        <span className="font-mono text-[11px] tabular-nums text-ink-soft ml-1">
          {value.toFixed(1)}
        </span>
      ) : null}
    </span>
  )
}
