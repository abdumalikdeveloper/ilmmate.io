'use client'

import { useEffect, useState } from 'react'
import { Button } from '@ilmmate/ui'

type Badge = {
  id: string
  name: string
  description: string
  icon: string
  tier: 'bronze' | 'silver' | 'gold' | 'legendary'
}

type Props = {
  badge: Badge
  onClose: () => void
}

const TIER_COLORS: Record<Badge['tier'], { color: string; glow: boolean }> = {
  bronze: { color: '#C77B3E', glow: false },
  silver: { color: '#A8A8A8', glow: false },
  gold: { color: '#FFA02E', glow: true },
  legendary: { color: '#9AD872', glow: true },
}

const TIER_LABELS: Record<Badge['tier'], string> = {
  bronze: 'Bronza',
  silver: 'Kumush',
  gold: 'Oltin',
  legendary: 'Afsonaviy',
}

/**
 * Small celebration modal when a new badge is unlocked.
 *
 * Smaller and less ceremonial than the level-up modal — badges are smaller
 * achievements, level-ups are major milestones.
 */
export function BadgeUnlockedModal({ badge, onClose }: Props) {
  const [mounted, setMounted] = useState(false)
  const tier = TIER_COLORS[badge.tier]

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 50)
    return () => clearTimeout(t)
  }, [])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-6"
      style={{
        background: 'rgba(26, 26, 15, 0.75)',
        backdropFilter: 'blur(6px)',
        opacity: mounted ? 1 : 0,
        transition: 'opacity 0.3s ease-out',
      }}
      onClick={onClose}
    >
      <div
        className="relative max-w-sm w-full"
        onClick={(e) => e.stopPropagation()}
        style={{
          opacity: mounted ? 1 : 0,
          transform: mounted ? 'translateY(0) scale(1)' : 'translateY(20px) scale(0.92)',
          transition: 'all 0.4s ease-out 0.05s',
        }}
      >
        {/* Card */}
        <div
          className="rounded-[var(--radius)] bg-surface-card p-8 text-center"
          style={{
            border: `2px solid ${tier.color}`,
            boxShadow: tier.glow
              ? `0 0 40px ${tier.color}66, 0 20px 60px rgba(0,0,0,0.3)`
              : `0 20px 60px rgba(0,0,0,0.3)`,
          }}
        >
          {/* Badge icon with halo */}
          <div className="relative mx-auto w-24 h-24 flex items-center justify-center mb-5">
            <div
              className="absolute inset-0 rounded-full"
              style={{
                background: `radial-gradient(circle, ${tier.color}55 0%, transparent 70%)`,
                animation: 'badge-pulse 2s ease-in-out infinite',
              }}
            />
            <span className="relative text-[64px] leading-none">
              {badge.icon}
            </span>
          </div>

          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
            Yangi yutuq · {TIER_LABELS[badge.tier]}
          </p>
          <h2 className="mt-2 font-display text-[32px] leading-tight tracking-tight text-ink">
            {badge.name}
          </h2>
          <p className="mt-3 text-[14px] text-ink-muted leading-relaxed">
            {badge.description}
          </p>

          <div className="mt-6">
            <Button size="md" onClick={onClose}>
              Davom etish →
            </Button>
          </div>
        </div>

        <style>{`
          @keyframes badge-pulse {
            0%, 100% { transform: scale(1); opacity: 0.6; }
            50% { transform: scale(1.15); opacity: 0.9; }
          }
        `}</style>
      </div>
    </div>
  )
}
