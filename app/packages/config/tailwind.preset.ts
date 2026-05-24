/**
 * ilmmate Tailwind preset
 * Source of truth: packages/ui/src/styles/tokens.css
 */

import type { Config } from 'tailwindcss'
import animatePlugin from 'tailwindcss-animate'

export const ilmmatePreset: Partial<Config> = {
  // tailwindcss-animate adds `animate-in`, `fade-in-0`, `zoom-in-95`, etc.
  // Required for Radix UI components (Dialog, Select, Tabs) to animate properly.
  plugins: [animatePlugin],
  theme: {
    extend: {
      colors: {
        // Brand palette
        'green-deep': 'var(--color-green-deep)',
        'green-dark': 'var(--color-green-deep)',
        'green-mid': 'var(--color-green-mid)',
        'green-light': 'var(--color-green-light)',
        yellow: 'var(--color-yellow)',
        'yellow-soft': 'var(--color-yellow)',
        orange: 'var(--color-orange)',

        // Surfaces
        cream: 'var(--color-cream)',
        surface: 'var(--color-surface)',
        'surface-card': 'var(--color-surface-card)',

        // Ink (text + dark surfaces)
        ink: 'var(--color-ink)',
        'ink-deep': 'var(--color-ink)',
        'ink-muted': 'var(--color-ink-muted)',
        'ink-soft': 'var(--color-ink-soft)',

        // Borders
        border: 'var(--color-border)',
        'border-strong': 'var(--color-border-strong)',

        // Aura (per-subject accent for Nur system)
        'aura-it': 'var(--color-aura-it)',
        'aura-econ': 'var(--color-aura-econ)',
        'aura-lang': 'var(--color-aura-lang)',
        'aura-sci': 'var(--color-aura-sci)',
        'aura-hum': 'var(--color-aura-hum)',
        'aura-math': 'var(--color-aura-math)',

        // Semantic
        success: 'var(--color-success)',
        warning: 'var(--color-warning)',
        danger: 'var(--color-danger)',
      },
      fontFamily: {
        body: ['var(--font-body)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        DEFAULT: 'var(--radius)',
        pill: 'var(--radius-pill)',
      },
      boxShadow: {
        soft: 'var(--shadow-soft)',
        elevated: 'var(--shadow-elevated)',
        aura: 'var(--shadow-aura)',
      },
      animation: {
        pulse: 'pulse 2.4s ease-in-out infinite',
        'aura-rotate': 'aura-rotate 8s linear infinite',
        sunrise: 'sunrise 1.6s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        shimmer: 'shimmer 2s linear infinite',
      },
      keyframes: {
        pulse: {
          '0%, 100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.5)', opacity: '0.7' },
        },
        'aura-rotate': {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        sunrise: {
          '0%': { opacity: '0', transform: 'translateY(8px) scale(0.96)', filter: 'blur(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)', filter: 'blur(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
}

export default ilmmatePreset
