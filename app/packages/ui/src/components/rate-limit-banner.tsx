'use client'

import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '../lib/cn'
import { uz } from '../i18n/uz'
import { Button } from './button'
import { SparkIcon } from '../icons/brand'

/**
 * RateLimitBanner — shown when a user hits a feature limit.
 *
 * Two modes (per DECISIONS.md §0):
 *   - "hidden":      Generic friendly message, no mention of tiers/limits.
 *                    Used Month 1 while limits are not publicly disclosed.
 *   - "transparent": Acknowledges the limit, mentions premium as upgrade path.
 *                    Used Month 2+ when premium tier is live.
 *
 * Mode is controlled by the prop, which in turn is set by the parent based on
 * the `NEXT_PUBLIC_LIMITS_VISIBLE` env var. This means flipping the messaging
 * platform-wide is a single config change, not a feature sprint.
 *
 * All copy comes from `i18n/uz.ts` — translators can review/edit one file.
 */

export interface RateLimitBannerProps extends HTMLAttributes<HTMLDivElement> {
  /** Display mode — determined by parent based on env / feature flag. */
  mode: 'hidden' | 'transparent'
  /** For transparent mode: the actual daily limit, interpolated into copy. */
  limit?: number
  /** Called when user clicks the secondary CTA. */
  onSecondaryAction?: () => void
  /** Called when user clicks the premium CTA (transparent mode only). */
  onPremiumAction?: () => void
}

export const RateLimitBanner = forwardRef<HTMLDivElement, RateLimitBannerProps>(
  function RateLimitBanner(
    { mode, limit, onSecondaryAction, onPremiumAction, className, ...props },
    ref,
  ) {
    const copy = mode === 'hidden' ? uz.rate_limit.hidden : uz.rate_limit.transparent
    const description =
      mode === 'transparent' && limit !== undefined
        ? uz.rate_limit.transparent.description.replace('{limit}', limit.toString())
        : copy.description

    return (
      <div
        ref={ref}
        role="status"
        className={cn(
          'flex flex-col gap-4 rounded-[var(--radius)] border border-border bg-surface-card p-5',
          'sm:flex-row sm:items-center sm:gap-5',
          className,
        )}
        {...props}
      >
        {/* Symbolic illustration — a setting sun (dusk, not done forever) */}
        <div
          aria-hidden
          className="shrink-0 inline-flex h-14 w-14 items-center justify-center rounded-full bg-yellow/30"
        >
          <SparkIcon size={28} className="text-orange" />
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="font-display text-[18px] text-ink leading-tight tracking-tight">
            {copy.title}
          </h3>
          <p className="mt-1 text-sm text-ink-muted leading-relaxed">{description}</p>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch lg:flex-row">
          {mode === 'transparent' && onPremiumAction ? (
            <Button variant="primary" size="sm" onClick={onPremiumAction}>
              {uz.rate_limit.transparent.premium_cta}
            </Button>
          ) : null}
          {onSecondaryAction ? (
            <Button variant="ghost" size="sm" onClick={onSecondaryAction}>
              {mode === 'hidden'
                ? uz.rate_limit.hidden.cta
                : uz.rate_limit.transparent.free_cta}
            </Button>
          ) : null}
        </div>
      </div>
    )
  },
)
