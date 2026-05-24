/**
 * Skeleton loaders — show during data fetch instead of empty pages.
 *
 * Uses a subtle horizontal shimmer (gradient sweep) instead of pulse,
 * so the page doesn't appear to "breathe" or jump in size. The effect
 * is slow and ambient, signaling work in progress without distracting.
 */

import type { CSSProperties } from 'react'

/** Base skeleton box — soft shimmer sweep */
export function Skeleton({
  className = '',
  style,
}: {
  className?: string
  style?: CSSProperties
}) {
  return (
    <div
      className={`ilmmate-skeleton rounded-[var(--radius-sm)] ${className}`}
      style={style}
    />
  )
}

/** Material card skeleton — used in Javon list */
export function MaterialCardSkeleton() {
  return (
    <div className="flex items-center gap-4 rounded-[var(--radius-sm)] border border-border bg-surface-card px-5 py-4">
      <Skeleton className="h-10 w-10 shrink-0" style={{ borderRadius: 8 }} />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  )
}

/** Continue card skeleton — featured material */
export function ContinueCardSkeleton() {
  return (
    <div className="mb-7 rounded-[var(--radius)] border border-border bg-surface-card p-8 space-y-4">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-8 w-3/4" />
      <Skeleton className="h-3 w-1/2" />
      <div className="flex gap-2 mt-5">
        <Skeleton className="h-10 w-40" style={{ borderRadius: 999 }} />
        <Skeleton className="h-10 w-32" style={{ borderRadius: 999 }} />
      </div>
    </div>
  )
}

/** Stat card skeleton */
export function StatCardSkeleton() {
  return (
    <div className="rounded-[var(--radius-sm)] border border-border bg-surface-card p-5 flex items-center justify-between gap-4">
      <div className="space-y-2">
        <Skeleton className="h-8 w-12" />
        <Skeleton className="h-3 w-20" />
      </div>
      <Skeleton className="h-10 w-16" />
    </div>
  )
}

/** Leaderboard row skeleton */
export function LeaderboardRowSkeleton() {
  return (
    <div className="flex items-center gap-4 rounded-[var(--radius-sm)] border border-border bg-surface-card px-4 py-3">
      <Skeleton className="h-10 w-10 shrink-0" style={{ borderRadius: '50%' }} />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-3 w-1/4" />
      </div>
      <div className="text-right space-y-1.5">
        <Skeleton className="h-5 w-14 ml-auto" />
        <Skeleton className="h-3 w-8 ml-auto" />
      </div>
    </div>
  )
}

/** Generic page skeleton — large heading + content */
export function PageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-2/3" />
      </div>
      <Skeleton className="h-32 w-full" style={{ borderRadius: 20 }} />
      <div className="space-y-2">
        <MaterialCardSkeleton />
        <MaterialCardSkeleton />
        <MaterialCardSkeleton />
      </div>
    </div>
  )
}
