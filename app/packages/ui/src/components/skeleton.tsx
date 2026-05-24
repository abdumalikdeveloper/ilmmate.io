import { forwardRef, type HTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../lib/cn'
import { uz } from '../i18n/uz'

/**
 * Skeleton — placeholder for content that's still loading.
 *
 * Uses a subtle shimmer gradient that respects prefers-reduced-motion.
 * The shimmer is implemented in CSS rather than JS so it's free at runtime.
 *
 * Shapes:
 *   - text: rounded line, fixed height matching body text
 *   - title: taller, for headings
 *   - paragraph: stacks 3 text lines with the last shorter
 *   - circle: square with rounded-full for avatars
 *   - rect: arbitrary block (set width/height via className)
 */

const skeletonVariants = cva(
  [
    'bg-gradient-to-r from-surface via-border to-surface',
    'bg-[length:200%_100%]',
    'motion-safe:animate-[shimmer_2s_linear_infinite]',
  ],
  {
    variants: {
      shape: {
        text: 'h-4 rounded-sm',
        title: 'h-7 rounded-sm',
        circle: 'rounded-full aspect-square',
        rect: 'rounded-sm',
      },
    },
    defaultVariants: { shape: 'text' },
  },
)

export interface SkeletonProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof skeletonVariants> {}

export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(function Skeleton(
  { className, shape, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      role="status"
      aria-label={uz.skeleton.aria_label}
      aria-live="polite"
      className={cn(skeletonVariants({ shape }), className)}
      {...props}
    />
  )
})

/**
 * Skeleton.Paragraph — pre-composed 3-line text block.
 * Last line is shorter to mimic natural prose.
 */
export const SkeletonParagraph = forwardRef<
  HTMLDivElement,
  HTMLAttributes<HTMLDivElement> & { lines?: number }
>(function SkeletonParagraph({ className, lines = 3, ...props }, ref) {
  return (
    <div
      ref={ref}
      role="status"
      aria-label={uz.skeleton.aria_label}
      className={cn('flex flex-col gap-2.5', className)}
      {...props}
    >
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          shape="text"
          // Last line is 70% width for visual rhythm
          style={{ width: i === lines - 1 ? '70%' : '100%' }}
        />
      ))}
    </div>
  )
})
