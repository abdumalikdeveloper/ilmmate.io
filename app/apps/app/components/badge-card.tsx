'use client'

/**
 * Badge card — renders a single badge with tier-specific styling.
 *
 * Tiers:
 *   bronze     — subtle, no glow
 *   silver     — silver border accent
 *   gold       — gold border + faint glow
 *   legendary  — gradient border + strong glow + sparkle
 *
 * Locked badges are grayscale + dashed border regardless of tier.
 */

type Tier = 'bronze' | 'silver' | 'gold' | 'legendary'

type Props = {
  id: string
  name: string
  icon: string
  tier: Tier
  unlocked: boolean
  description?: string
  /** When unlocked — pass the date to show on hover. */
  unlockedAt?: Date | string | null
  size?: 'sm' | 'md'
}

const TIER_STYLES: Record<
  Tier,
  {
    border: string
    bg: string
    glow: string | null
    label: string
    labelColor: string
  }
> = {
  bronze: {
    border: '#C8A57A',
    bg: 'rgba(200, 165, 122, 0.08)',
    glow: null,
    label: 'Bronze',
    labelColor: '#C8A57A',
  },
  silver: {
    border: '#B8B8B8',
    bg: 'rgba(184, 184, 184, 0.10)',
    glow: null,
    label: 'Kumush',
    labelColor: '#888888',
  },
  gold: {
    border: '#FFA02E',
    bg: 'rgba(255, 160, 46, 0.10)',
    glow: '0 0 12px rgba(255, 160, 46, 0.25)',
    label: 'Oltin',
    labelColor: '#D97706',
  },
  legendary: {
    border: '#468432',
    bg: 'linear-gradient(135deg, rgba(255, 239, 145, 0.15) 0%, rgba(154, 216, 114, 0.15) 100%)',
    glow: '0 0 16px rgba(70, 132, 50, 0.35)',
    label: 'Afsonaviy',
    labelColor: '#468432',
  },
}

export function BadgeCard({
  name,
  icon,
  tier,
  unlocked,
  description,
  unlockedAt,
  size = 'md',
}: Props) {
  const style = TIER_STYLES[tier]
  const iconSize = size === 'sm' ? 'text-[22px]' : 'text-[28px]'
  const nameSize = size === 'sm' ? 'text-[11px]' : 'text-[12px]'

  const tooltip = description
    ? unlockedAt
      ? `${description} · ${new Date(unlockedAt).toLocaleDateString('uz-UZ', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })}`
      : description
    : undefined

  if (!unlocked) {
    return (
      <div
        className="rounded-[var(--radius-sm)] border border-dashed border-border bg-surface p-3 text-center opacity-40"
        title={tooltip}
      >
        <div className={`${iconSize} leading-none grayscale`}>{icon}</div>
        <p
          className={`mt-2 font-display ${nameSize} leading-tight text-ink-soft`}
        >
          {name}
        </p>
      </div>
    )
  }

  return (
    <div
      className="relative rounded-[var(--radius-sm)] p-3 text-center transition-all hover:-translate-y-0.5"
      style={{
        background: style.bg,
        border: `1px solid ${style.border}`,
        boxShadow: style.glow ?? undefined,
      }}
      title={tooltip}
    >
      {/* Sparkle for legendary */}
      {tier === 'legendary' ? (
        <span
          aria-hidden
          className="absolute top-1 right-1 text-[10px]"
          style={{ filter: 'drop-shadow(0 0 4px rgba(255, 160, 46, 0.8))' }}
        >
          ✦
        </span>
      ) : null}

      <div className={`${iconSize} leading-none`}>{icon}</div>
      <p className={`mt-2 font-display ${nameSize} leading-tight text-ink`}>
        {name}
      </p>

      {/* Tier mini-label (only for gold/legendary, where it matters) */}
      {(tier === 'gold' || tier === 'legendary') && size === 'md' ? (
        <p
          className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em]"
          style={{ color: style.labelColor }}
        >
          {style.label}
        </p>
      ) : null}
    </div>
  )
}
