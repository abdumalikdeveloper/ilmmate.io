import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Merges class names with Tailwind-aware conflict resolution.
 *
 * Use this everywhere we conditionally compose classes:
 *
 *   cn('px-4', isActive && 'bg-green-mid', className)
 *
 * Without twMerge, `cn('px-4', 'px-8')` would produce both classes and the
 * cascade order would decide. With twMerge, the later one wins as expected.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
