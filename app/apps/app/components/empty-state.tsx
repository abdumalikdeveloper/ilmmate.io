'use client'

import Link from 'next/link'
import { type ReactNode } from 'react'
import { Button } from '@ilmmate/ui'

/**
 * Reusable empty state — used wherever a list / section has no data.
 *
 * Consistent design across the app:
 *   - Yellow-soft circle icon at top
 *   - Display heading
 *   - Muted explainer
 *   - Optional action button
 *
 * Variants:
 *   - 'default' — dashed border, surface-card background
 *   - 'plain'   — no border, just content (for inline sections)
 */

type Props = {
  /** Emoji or single character for the icon circle */
  icon?: string
  title: string
  description?: string
  /** Primary action — { label, href } or { label, onClick } */
  action?:
    | { label: string; href: string }
    | { label: string; onClick: () => void }
  /** Optional secondary action */
  secondaryAction?: ReactNode
  variant?: 'default' | 'plain'
  className?: string
}

export function EmptyState({
  icon = '∞',
  title,
  description,
  action,
  secondaryAction,
  variant = 'default',
  className = '',
}: Props) {
  return (
    <div
      className={[
        'text-center',
        variant === 'default'
          ? 'rounded-[var(--radius)] border border-dashed border-border bg-surface-card p-10 sm:p-12'
          : 'py-10',
        className,
      ].join(' ')}
    >
      {/* Icon circle */}
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-yellow-soft border-2 border-orange">
        <span className="font-display italic text-[28px] text-orange leading-none">
          {icon}
        </span>
      </div>

      {/* Title */}
      <h2 className="font-display text-[24px] sm:text-[28px] leading-tight tracking-tight text-ink">
        {title}
      </h2>

      {/* Description */}
      {description ? (
        <p className="mt-3 text-[14px] leading-relaxed text-ink-muted max-w-md mx-auto">
          {description}
        </p>
      ) : null}

      {/* Actions */}
      {action || secondaryAction ? (
        <div className="mt-7 flex gap-3 justify-center flex-wrap">
          {action ? (
            'href' in action ? (
              <Link href={action.href}>
                <Button size="md">{action.label} →</Button>
              </Link>
            ) : (
              <Button size="md" onClick={action.onClick}>
                {action.label} →
              </Button>
            )
          ) : null}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  )
}
