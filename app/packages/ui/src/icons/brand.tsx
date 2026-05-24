import { forwardRef, type SVGProps } from 'react'
import { cn } from '../lib/cn'

/**
 * Symbolic icon set for ilmmate.
 *
 * Design principles:
 *  - Geometric, abstract only — no human silhouettes
 *  - 24×24 viewBox, 1.5 stroke width, round caps and joins
 *  - currentColor for stroke and fill — themed via CSS color
 *  - Forward refs to enable composition with Tooltip, etc.
 *
 * Icons here are the *brand* icons. For utility icons (chevron, x, etc.)
 * we use lucide-react in component code.
 */

type IconProps = SVGProps<SVGSVGElement> & {
  size?: number | string
}

const baseProps = (size: number | string = 24, className?: string) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  xmlns: 'http://www.w3.org/2000/svg',
  className: cn('shrink-0', className),
  'aria-hidden': true as const,
})

/** Sunrise — primary brand symbol. Used in nav logo, loading states, completion. */
export const SunriseIcon = forwardRef<SVGSVGElement, IconProps>(
  ({ size, className, ...props }, ref) => (
    <svg ref={ref} {...baseProps(size, className)} {...props}>
      <path
        d="M12 4v3M5.6 6.6l2.1 2.1M2 13h3M19 13h3M16.3 8.7l2.1-2.1"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M5 18h14M3 21h18"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="12" cy="14" r="4" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ),
)
SunriseIcon.displayName = 'SunriseIcon'

/** Aura — concentric rings symbol. Used for profile/identity contexts. */
export const AuraIcon = forwardRef<SVGSVGElement, IconProps>(
  ({ size, className, ...props }, ref) => (
    <svg ref={ref} {...baseProps(size, className)} {...props}>
      <circle cx="12" cy="12" r="3" fill="currentColor" />
      <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="1.5" opacity="0.6" />
      <circle cx="12" cy="12" r="11" stroke="currentColor" strokeWidth="1" opacity="0.3" strokeDasharray="2 3" />
    </svg>
  ),
)
AuraIcon.displayName = 'AuraIcon'

/** Spark — small accent. Used in Nur counter, achievements, premium markers. */
export const SparkIcon = forwardRef<SVGSVGElement, IconProps>(
  ({ size, className, ...props }, ref) => (
    <svg ref={ref} {...baseProps(size, className)} {...props}>
      <path
        d="M12 2v6M12 16v6M2 12h6M16 12h6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="12" cy="12" r="2" fill="currentColor" />
    </svg>
  ),
)
SparkIcon.displayName = 'SparkIcon'

/** Path — diagonal arc. Used for roadmap, journey, progression. */
export const PathIcon = forwardRef<SVGSVGElement, IconProps>(
  ({ size, className, ...props }, ref) => (
    <svg ref={ref} {...baseProps(size, className)} {...props}>
      <path
        d="M4 20C4 12 12 12 12 4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="4" cy="20" r="2" fill="currentColor" />
      <circle cx="12" cy="4" r="2" fill="currentColor" />
    </svg>
  ),
)
PathIcon.displayName = 'PathIcon'

/** Constellation — node graph symbol. Used for mind maps, knowledge maps. */
export const ConstellationIcon = forwardRef<SVGSVGElement, IconProps>(
  ({ size, className, ...props }, ref) => (
    <svg ref={ref} {...baseProps(size, className)} {...props}>
      <line x1="6" y1="6" x2="12" y2="12" stroke="currentColor" strokeWidth="1" opacity="0.5" />
      <line x1="12" y1="12" x2="18" y2="8" stroke="currentColor" strokeWidth="1" opacity="0.5" />
      <line x1="12" y1="12" x2="8" y2="18" stroke="currentColor" strokeWidth="1" opacity="0.5" />
      <line x1="12" y1="12" x2="18" y2="18" stroke="currentColor" strokeWidth="1" opacity="0.5" />
      <circle cx="12" cy="12" r="2.5" fill="currentColor" />
      <circle cx="6" cy="6" r="1.5" fill="currentColor" />
      <circle cx="18" cy="8" r="1.5" fill="currentColor" />
      <circle cx="8" cy="18" r="1.5" fill="currentColor" />
      <circle cx="18" cy="18" r="1.5" fill="currentColor" />
    </svg>
  ),
)
ConstellationIcon.displayName = 'ConstellationIcon'

/** Card — stacked rectangles. Used for flashcards. */
export const CardIcon = forwardRef<SVGSVGElement, IconProps>(
  ({ size, className, ...props }, ref) => (
    <svg ref={ref} {...baseProps(size, className)} {...props}>
      <rect x="5" y="7" width="12" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />
      <rect x="7" y="5" width="12" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" fill="var(--color-cream)" />
      <path d="M10 11h6M10 14h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
)
CardIcon.displayName = 'CardIcon'

/** Book — open book outline. Used for library, content. */
export const BookIcon = forwardRef<SVGSVGElement, IconProps>(
  ({ size, className, ...props }, ref) => (
    <svg ref={ref} {...baseProps(size, className)} {...props}>
      <path
        d="M3 5c3 0 6 1 9 2 3-1 6-2 9-2v13c-3 0-6 1-9 2-3-1-6-2-9-2V5z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M12 7v13" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ),
)
BookIcon.displayName = 'BookIcon'

/** Telegram — official Telegram brand mark, simplified. */
export const TelegramIcon = forwardRef<SVGSVGElement, IconProps>(
  ({ size, className, ...props }, ref) => (
    <svg ref={ref} {...baseProps(size, className)} {...props}>
      <path
        d="M21.5 4.5L2.5 11.5l5 2 2 6 3.5-4 5 4 3.5-15z"
        fill="currentColor"
      />
    </svg>
  ),
)
TelegramIcon.displayName = 'TelegramIcon'

/** Google — G mark. */
export const GoogleIcon = forwardRef<SVGSVGElement, IconProps>(
  ({ size, className, ...props }, ref) => (
    <svg ref={ref} {...baseProps(size, className)} {...props}>
      <path
        d="M21.5 12.2c0-.7-.06-1.4-.2-2H12v3.8h5.3c-.2 1.2-.9 2.2-2 2.9v2.4h3.2c1.9-1.7 3-4.3 3-7.1z"
        fill="#4285F4"
      />
      <path
        d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.4c-.9.6-2 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1H3v2.5C4.6 19.8 8 22 12 22z"
        fill="#34A853"
      />
      <path
        d="M6.4 14.1c-.2-.6-.3-1.3-.3-2.1s.1-1.4.3-2.1V7.4H3C2.3 8.8 2 10.4 2 12s.3 3.2 1 4.6l3.4-2.5z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.8C16.9 2.9 14.7 2 12 2 8 2 4.6 4.2 3 7.4l3.4 2.5C7.2 7.6 9.4 5.9 12 5.9z"
        fill="#EA4335"
      />
    </svg>
  ),
)
GoogleIcon.displayName = 'GoogleIcon'
