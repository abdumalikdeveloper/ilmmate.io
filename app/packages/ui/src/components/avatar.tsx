'use client'

import { forwardRef, useState, useEffect, type HTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../lib/cn'
import { uz } from '../i18n/uz'
import { AuraRing } from './aura-ring'
import type { Aura } from '../lib/aura'

/**
 * Avatar — user identity primitive.
 *
 * Handles:
 *   - Image loading with graceful fallback to initials
 *   - Initials extraction from full name (Uzbek-aware: respects diacritics)
 *   - Optional aura ring wrapper (passes through to AuraRing)
 *   - Multiple sizes
 *
 * Naming nuance: Uzbek names often look like "Aliyev Alisher Otabekovich"
 * (Family Name, Given Name, Patronymic). For initials we extract the first
 * letter of each word and join up to two. For "Aliyev Alisher" → "AA".
 * For a single name → first two letters: "Alisher" → "AL".
 */

const avatarSizeVariants = cva('relative inline-flex shrink-0 overflow-hidden rounded-full', {
  variants: {
    size: {
      xs: 'h-6 w-6 text-[10px]',
      sm: 'h-8 w-8 text-xs',
      md: 'h-10 w-10 text-sm',
      lg: 'h-14 w-14 text-base',
      xl: 'h-20 w-20 text-xl',
    },
  },
  defaultVariants: { size: 'md' },
})

const SIZE_PX: Record<NonNullable<AvatarProps['size']>, number> = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 56,
  xl: 80,
}

export interface AvatarProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof avatarSizeVariants> {
  /** Image URL. Falls back to initials if missing or fails to load. */
  src?: string
  /** User's full name. Used for initials and the alt text. */
  name?: string
  /** When set, wraps the avatar in an AuraRing. */
  aura?: Aura
  /** When aura is set: intensity 0–1 for the ring glow. */
  auraIntensity?: number
  /** When aura is set: show "at risk" indicator (streak fading). */
  atRisk?: boolean
}

export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(function Avatar(
  {
    src,
    name,
    size = 'md',
    aura,
    auraIntensity = 0.8,
    atRisk = false,
    className,
    ...props
  },
  ref,
) {
  const [imageLoaded, setImageLoaded] = useState<boolean>(!src)
  const [imageFailed, setImageFailed] = useState(false)

  // Reset state when src changes
  useEffect(() => {
    if (!src) {
      setImageLoaded(true)
      setImageFailed(false)
      return
    }
    setImageLoaded(false)
    setImageFailed(false)
  }, [src])

  const initials = name ? extractInitials(name) : null
  const displayName = name ?? uz.avatar.fallback

  const inner = (
    <div
      ref={ref}
      className={cn(
        avatarSizeVariants({ size }),
        'bg-surface text-ink font-medium select-none',
        className,
      )}
      role="img"
      aria-label={displayName}
      {...props}
    >
      {src && !imageFailed ? (
        <>
          {!imageLoaded ? (
            <div className="absolute inset-0 flex items-center justify-center bg-surface text-ink-soft">
              {initials}
            </div>
          ) : null}
          <img
            src={src}
            alt=""
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageFailed(true)}
            className={cn(
              'h-full w-full object-cover transition-opacity duration-200',
              !imageLoaded && 'opacity-0',
            )}
          />
        </>
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-surface text-ink-muted uppercase tracking-wider">
          {initials ?? '·'}
        </div>
      )}
    </div>
  )

  if (aura) {
    return (
      <AuraRing
        aura={aura}
        size={SIZE_PX[size ?? 'md'] + 8}
        intensity={auraIntensity}
        atRisk={atRisk}
      >
        {inner}
      </AuraRing>
    )
  }

  return inner
})

/**
 * Extract initials from a name. Handles Uzbek naming patterns.
 *
 *   "Aliyev Alisher Otabekovich" → "AA"
 *   "Alisher Aliyev" → "AA"
 *   "Alisher" → "AL"
 *   "" → "·"
 */
function extractInitials(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return '·'

  const words = trimmed.split(/\s+/).filter(Boolean)

  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase()
  }

  // Single word — take first two letters
  return words[0].slice(0, 2).toUpperCase()
}
