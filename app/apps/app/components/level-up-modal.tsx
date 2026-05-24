'use client'

import { useEffect, useState } from 'react'
import { Button } from '@ilmmate/ui'

type Props = {
  levelName: string
  tagline: string
  color: string
  glow: boolean
  onClose: () => void
}

/**
 * Full-screen celebration modal when user crosses a level threshold.
 *
 * Animations:
 *   - Backdrop fade-in
 *   - Glow pulse around center
 *   - Level name + tagline slide-up
 *   - Subtle ambient particles (cream dust)
 */
export function LevelUpModal({
  levelName,
  tagline,
  color,
  glow,
  onClose,
}: Props) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 50)
    return () => clearTimeout(t)
  }, [])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-6"
      style={{
        background: 'rgba(26, 26, 15, 0.85)',
        backdropFilter: 'blur(8px)',
        opacity: mounted ? 1 : 0,
        transition: 'opacity 0.4s ease-out',
      }}
      onClick={onClose}
    >
      {/* Radial glow background */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at center, ${color}55 0%, transparent 60%)`,
          opacity: mounted ? 1 : 0,
          transition: 'opacity 0.8s ease-out 0.2s',
        }}
      />

      {/* Card */}
      <div
        className="relative max-w-md w-full"
        onClick={(e) => e.stopPropagation()}
        style={{
          opacity: mounted ? 1 : 0,
          transform: mounted ? 'translateY(0)' : 'translateY(24px)',
          transition: 'all 0.5s ease-out 0.1s',
        }}
      >
        {/* Animated orb */}
        <div className="flex justify-center mb-8">
          <div
            className="relative w-32 h-32 rounded-full"
            style={{
              background: `radial-gradient(circle, ${color} 0%, ${color}88 60%, transparent 100%)`,
              boxShadow: glow
                ? `0 0 60px ${color}, 0 0 120px ${color}88`
                : `0 0 40px ${color}aa`,
              animation: 'nur-pulse 2.4s ease-in-out infinite',
            }}
          >
            <div
              className="absolute inset-4 rounded-full"
              style={{
                background: 'rgba(255, 253, 244, 0.4)',
                animation: 'nur-pulse-inner 2.4s ease-in-out infinite',
              }}
            />
          </div>
        </div>

        {/* Text */}
        <div className="text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-cream/70">
            Yangi daraja
          </p>
          <h2
            className="mt-2 font-display text-[56px] leading-none italic"
            style={{ color }}
          >
            {levelName}
          </h2>
          <p className="mt-4 text-[15px] text-cream/90 max-w-xs mx-auto leading-relaxed">
            {tagline}
          </p>
        </div>

        {/* CTA */}
        <div className="mt-10 flex justify-center">
          <Button size="lg" onClick={onClose}>
            Davom etish →
          </Button>
        </div>
      </div>

      <style>{`
        @keyframes nur-pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.08); }
        }
        @keyframes nur-pulse-inner {
          0%, 100% { transform: scale(1); opacity: 0.4; }
          50% { transform: scale(0.9); opacity: 0.6; }
        }
      `}</style>
    </div>
  )
}
