'use client'

import { Avatar } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

/**
 * Avatar with Nur level ring + name + progress.
 *
 * Three modes:
 *   - 'full' (default): ring + name + percent below
 *   - 'compact': just ring + small name
 *   - 'ring-only': just the ring (for nav bars where space is tight)
 *
 * The ring color comes from the user's current level. The progress is
 * shown as a partial circle around the avatar.
 */

type Props = {
  name?: string | null
  src?: string | null
  size?: 'sm' | 'md' | 'lg'
  mode?: 'full' | 'compact' | 'ring-only'
}

const SIZES = {
  sm: { avatar: 40, ring: 48, stroke: 2 },
  md: { avatar: 56, ring: 66, stroke: 2.5 },
  lg: { avatar: 72, ring: 84, stroke: 3 },
}

export function NurAvatar({
  name,
  src,
  size = 'md',
  mode = 'full',
}: Props) {
  const statusQuery = trpc.nur.getStatus.useQuery(undefined, {
    staleTime: 15_000,
  })
  const status = statusQuery.data
  const dims = SIZES[size]

  // Ring geometry
  const ringSize = dims.ring
  const radius = (ringSize - dims.stroke) / 2
  const circumference = 2 * Math.PI * radius
  const progress = status?.progressToNext ?? 0
  // Show subtle full ring at level 1 (Uchqun) — empty looks broken
  const isUchqun = status?.level.index === 1
  const fillFraction = isUchqun ? 0 : progress
  const strokeDashoffset = circumference * (1 - fillFraction)

  return (
    <div className="flex items-center gap-3">
      {/* Avatar + ring container */}
      <div
        className="relative inline-flex items-center justify-center"
        style={{ width: ringSize, height: ringSize }}
      >
        {/* Background ring (faded) */}
        <svg
          width={ringSize}
          height={ringSize}
          className="absolute inset-0"
          style={{ transform: 'rotate(-90deg)' }}
        >
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={radius}
            fill="none"
            stroke="var(--color-border)"
            strokeWidth={dims.stroke}
          />
          {status && !isUchqun ? (
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              stroke={status.level.color}
              strokeWidth={dims.stroke}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              style={{
                transition: 'stroke-dashoffset 0.6s ease-out',
                filter: status.level.glow
                  ? `drop-shadow(0 0 4px ${status.level.color})`
                  : undefined,
              }}
            />
          ) : null}
        </svg>

        {/* Avatar inside */}
        <div className="relative">
          <Avatar
            size={size}
            name={name ?? 'User'}
            src={src ?? undefined}
          />
        </div>
      </div>

      {/* Text part — name + level + progress */}
      {mode === 'full' && status ? (
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p
              className="font-display text-[15px] leading-none text-ink truncate"
              style={{ maxWidth: 160 }}
            >
              {name ?? "O'quvchi"}
            </p>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-pill px-2 py-0.5 text-[11px] font-medium"
              style={{
                background: `${status.level.color}33`, // ~20% alpha
                color: 'var(--color-ink)',
                border: `1px solid ${status.level.color}`,
              }}
            >
              <span
                className="inline-block w-1.5 h-1.5 rounded-full"
                style={{
                  background: status.level.color,
                  boxShadow: status.level.glow
                    ? `0 0 4px ${status.level.color}`
                    : undefined,
                }}
              />
              {status.level.name}
            </span>
            {status.next ? (
              <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft tabular-nums">
                {Math.round(progress * 100)}% → {status.next.name}
              </span>
            ) : (
              <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-orange">
                MAX
              </span>
            )}
          </div>
        </div>
      ) : mode === 'compact' && status ? (
        <div className="min-w-0">
          <p className="font-display text-[15px] leading-none text-ink truncate">
            {name ?? "O'quvchi"}
          </p>
          <p
            className="mt-1 font-mono text-[10px] uppercase tracking-[0.08em]"
            style={{ color: status.level.color }}
          >
            {status.level.name}
          </p>
        </div>
      ) : null}
    </div>
  )
}
