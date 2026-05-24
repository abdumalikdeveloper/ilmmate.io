/**
 * Minimal line-style SVG icons.
 *
 * Hand-drawn to match ilmmate's symbolic, no-emoji aesthetic.
 * All icons are 18×18, 1.5 stroke, currentColor.
 *
 * Add icons as you need — keep them simple and geometric.
 */

import type { SVGProps } from 'react'

type Props = SVGProps<SVGSVGElement>

const base = {
  width: 18,
  height: 18,
  viewBox: '0 0 18 18',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export const IconHome = (p: Props) => (
  <svg {...base} {...p}>
    <path d="M3 8l6-5 6 5v7a1 1 0 01-1 1H4a1 1 0 01-1-1V8z" />
    <path d="M7 16v-5h4v5" />
  </svg>
)

export const IconToday = (p: Props) => (
  <svg {...base} {...p}>
    <rect x="3" y="4" width="12" height="11" rx="1.5" />
    <path d="M3 7h12M6 2v3M12 2v3" />
    <circle cx="9" cy="11" r="1.5" />
  </svg>
)

export const IconJavon = (p: Props) => (
  <svg {...base} {...p}>
    <rect x="3" y="3" width="12" height="12" rx="1.5" />
    <path d="M3 7h12M7 3v12" />
  </svg>
)

export const IconExplore = (p: Props) => (
  <svg {...base} {...p}>
    <circle cx="9" cy="9" r="6.5" />
    <path d="M12 6L10.5 10.5 6 12l1.5-4.5L12 6z" />
  </svg>
)

export const IconClasses = (p: Props) => (
  <svg {...base} {...p}>
    <circle cx="6" cy="7" r="2" />
    <circle cx="12" cy="7" r="2" />
    <path d="M3 14c0-1.5 1.5-3 3-3s3 1.5 3 3M9 14c0-1.5 1.5-3 3-3s3 1.5 3 3" />
  </svg>
)

export const IconRoadmap = (p: Props) => (
  <svg {...base} {...p}>
    <circle cx="4" cy="4" r="1.5" />
    <circle cx="14" cy="9" r="1.5" />
    <circle cx="6" cy="14" r="1.5" />
    <path d="M5.5 4.5L13 8M13 10L7 13" strokeDasharray="2 2" />
  </svg>
)

export const IconLeaderboard = (p: Props) => (
  <svg {...base} {...p}>
    <path d="M3 15h3v-6H3v6zM7.5 15h3V5h-3v10zM12 15h3v-3h-3v3z" />
  </svg>
)

export const IconFeed = (p: Props) => (
  <svg {...base} {...p}>
    <path d="M3 4h12M3 9h12M3 14h8" />
    <circle cx="13" cy="14" r="1.5" />
  </svg>
)

export const IconStreak = (p: Props) => (
  <svg {...base} {...p}>
    <path d="M9 2c1.5 2 3 4 3 6.5 0 1.5-.5 3-1.5 4M9 2C7.5 4 6 6 6 8.5 6 10 6.5 11.5 7.5 12.5M9 16c-2.5 0-4.5-2-4.5-4.5 0-1 .5-2 1-2.5 0 .5.5 1.5 1 2 0-2 1-3.5 2.5-4.5 0 1.5.5 2.5 1 3 .5-.5 1-1 1-1.5.5.5 1 1.5 1 2.5C13.5 14 11.5 16 9 16z" />
  </svg>
)

export const IconChallenge = (p: Props) => (
  <svg {...base} {...p}>
    <path d="M6 3h6v3a3 3 0 01-3 3 3 3 0 01-3-3V3z" />
    <path d="M6 4H4v1a2 2 0 002 2M12 4h2v1a2 2 0 01-2 2" />
    <path d="M7 13h4M9 9v4M7 15h4" />
  </svg>
)

export const IconBuddy = (p: Props) => (
  <svg {...base} {...p}>
    <circle cx="9" cy="6" r="2.5" />
    <path d="M3 15c0-2.5 2.5-4 6-4s6 1.5 6 4" />
    <path d="M14 5l1 1 2-2" />
  </svg>
)

export const IconMessages = (p: Props) => (
  <svg {...base} {...p}>
    <path d="M3 5a1 1 0 011-1h10a1 1 0 011 1v7a1 1 0 01-1 1H7l-3 3v-3a1 1 0 01-1-1V5z" />
  </svg>
)

export const IconRoadmapsPublic = (p: Props) => (
  <svg {...base} {...p}>
    <circle cx="9" cy="9" r="6.5" />
    <path d="M2.5 9h13M9 2.5c2 2 3 4 3 6.5s-1 4.5-3 6.5C7 13.5 6 11.5 6 9s1-4.5 3-6.5z" />
  </svg>
)

export const IconMistakes = (p: Props) => (
  <svg {...base} {...p}>
    <path d="M9 2v7M9 12v.5" strokeWidth={2} />
    <circle cx="9" cy="9" r="7" />
  </svg>
)

export const IconSaved = (p: Props) => (
  <svg {...base} {...p}>
    <path d="M5 3h8v12l-4-3-4 3V3z" />
  </svg>
)

export const IconLogout = (p: Props) => (
  <svg {...base} {...p}>
    <path d="M11 3h4v12h-4M8 6L5 9l3 3M5 9h8" />
  </svg>
)

export const IconSettings = (p: Props) => (
  <svg {...base} {...p}>
    <circle cx="9" cy="9" r="2.4" />
    <path d="M9 1.5v2M9 14.5v2M16.5 9h-2M3.5 9h-2M14.3 3.7l-1.4 1.4M5.1 12.9l-1.4 1.4M14.3 14.3l-1.4-1.4M5.1 5.1L3.7 3.7" />
  </svg>
)

export const IconMenu = (p: Props) => (
  <svg {...base} {...p}>
    <path d="M3 5h12M3 9h12M3 13h12" />
  </svg>
)

export const IconClose = (p: Props) => (
  <svg {...base} {...p}>
    <path d="M4 4l10 10M14 4L4 14" />
  </svg>
)

export const IconSearch = (p: Props) => (
  <svg {...base} {...p}>
    <circle cx="8" cy="8" r="5" />
    <path d="M12 12l3 3" />
  </svg>
)

export const IconBell = (p: Props) => (
  <svg {...base} {...p}>
    <path d="M4 12V8a5 5 0 0110 0v4l1 2H3l1-2zM7 15a2 2 0 004 0" />
  </svg>
)

// AI companion — a chat bubble with a spark/dot, symbolic of an AI helper.
export const IconCompanion = (p: Props) => (
  <svg {...base} {...p}>
    <path d="M3 5a1 1 0 011-1h10a1 1 0 011 1v7a1 1 0 01-1 1H7l-3 3v-3a1 1 0 01-1-1V5z" />
    <circle cx="9" cy="8.5" r="0.9" fill="currentColor" stroke="none" />
    <circle cx="6" cy="8.5" r="0.9" fill="currentColor" stroke="none" />
    <circle cx="12" cy="8.5" r="0.9" fill="currentColor" stroke="none" />
  </svg>
)
