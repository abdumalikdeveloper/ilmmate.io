'use client'

import { forwardRef, useMemo, type HTMLAttributes } from 'react'
import { Check, X } from 'lucide-react'
import { cn } from '../lib/cn'
import { uz } from '../i18n/uz'

/**
 * PasswordStrength — visual strength indicator + criteria checklist.
 *
 * Levels:
 *   - none (empty input): no bar, no checklist shown
 *   - weak: 1/4 bar (red)
 *   - fair: 2/4 bar (orange)
 *   - good: 3/4 bar (yellow-green)
 *   - strong: 4/4 bar (green)
 *
 * Criteria (used to compute strength and show inline checklist):
 *   1. Length >= 8 — required
 *   2. Has letter (a-z, A-Z, ot/oʻ, etc.) — required
 *   3. Has number — required for "good+"
 *   4. Has special char — optional, bumps to "strong"
 *
 * Per DECISIONS.md §16: minimum 8 chars, optional complexity.
 * This component shows recommendations without enforcing them strictly.
 */

export interface PasswordStrengthProps extends HTMLAttributes<HTMLDivElement> {
  /** Current password value to evaluate. */
  password: string
  /** Hide the criteria checklist, show only the bar. */
  barOnly?: boolean
}

type StrengthLevel = 'none' | 'weak' | 'fair' | 'good' | 'strong'

interface Criteria {
  length: boolean
  letter: boolean
  number: boolean
  special: boolean
}

function evaluatePassword(password: string): { level: StrengthLevel; criteria: Criteria } {
  const criteria: Criteria = {
    length: password.length >= 8,
    letter: /[a-zA-ZʻoʼOʼ]/.test(password),
    number: /\d/.test(password),
    special: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(password),
  }

  if (password.length === 0) return { level: 'none', criteria }

  // Count how many criteria pass
  const passed = Object.values(criteria).filter(Boolean).length

  // Length is the gating factor
  if (!criteria.length) return { level: 'weak', criteria }

  if (passed === 1) return { level: 'weak', criteria }
  if (passed === 2) return { level: 'fair', criteria }
  if (passed === 3) return { level: 'good', criteria }
  return { level: 'strong', criteria }
}

export const PasswordStrength = forwardRef<HTMLDivElement, PasswordStrengthProps>(
  function PasswordStrength({ password, barOnly, className, ...props }, ref) {
    const { level, criteria } = useMemo(() => evaluatePassword(password), [password])

    if (level === 'none') return null

    const segments = 4
    const filledMap: Record<StrengthLevel, number> = {
      none: 0,
      weak: 1,
      fair: 2,
      good: 3,
      strong: 4,
    }
    const filled = filledMap[level]

    const colorMap: Record<StrengthLevel, string> = {
      none: 'transparent',
      weak: 'var(--color-danger)',
      fair: 'var(--color-orange)',
      good: 'var(--color-green-light)',
      strong: 'var(--color-green-mid)',
    }

    return (
      <div ref={ref} className={cn('flex flex-col gap-2', className)} {...props}>
        {/* Bar segments */}
        <div className="flex items-center gap-1.5">
          {Array.from({ length: segments }).map((_, idx) => (
            <span
              key={idx}
              aria-hidden
              className="h-1 flex-1 rounded-pill transition-colors duration-300"
              style={{
                backgroundColor: idx < filled ? colorMap[level] : 'var(--color-border)',
              }}
            />
          ))}
          <span
            className="ml-2 font-mono text-[10px] uppercase tracking-[0.1em] tabular-nums"
            style={{ color: colorMap[level] }}
          >
            {uz.password.levels[level]}
          </span>
        </div>

        {/* Criteria checklist */}
        {!barOnly ? (
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
            <CriterionItem met={criteria.length} text={uz.password.hints.length} />
            <CriterionItem met={criteria.letter} text={uz.password.hints.letter} />
            <CriterionItem met={criteria.number} text={uz.password.hints.number} />
            <CriterionItem met={criteria.special} text={uz.password.hints.special} optional />
          </ul>
        ) : null}
      </div>
    )
  },
)

function CriterionItem({
  met,
  text,
  optional,
}: {
  met: boolean
  text: string
  optional?: boolean
}) {
  return (
    <li
      className={cn(
        'inline-flex items-center gap-1.5',
        met ? 'text-green-mid' : optional ? 'text-ink-soft' : 'text-ink-muted',
      )}
    >
      <span aria-hidden className="inline-flex h-3 w-3 items-center justify-center">
        {met ? (
          <Check className="h-3 w-3" strokeWidth={3} />
        ) : (
          <X className="h-3 w-3 opacity-40" strokeWidth={2.5} />
        )}
      </span>
      <span>{text}</span>
    </li>
  )
}
