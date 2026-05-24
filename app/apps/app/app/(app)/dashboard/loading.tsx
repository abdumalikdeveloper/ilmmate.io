import { Skeleton, StatCardSkeleton } from '@/components/skeletons'

/**
 * Dashboard-specific loading state.
 *
 * Mirrors the actual dashboard layout (greeting + today quest + cards)
 * so the user sees structural continuity when the page commits.
 */
export default function DashboardLoading() {
  return (
    <main className="mx-auto max-w-5xl px-6 lg:px-8 py-8 lg:py-10">
      {/* Greeting row */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <Skeleton className="h-14 w-14 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-7 w-40" />
          </div>
        </div>
        <Skeleton className="h-9 w-32 rounded-pill" />
      </div>

      {/* Today's quest hero */}
      <Skeleton className="h-32 w-full mb-6" style={{ borderRadius: 20 }} />

      {/* Materials list */}
      <div className="space-y-3 mb-8">
        <Skeleton className="h-4 w-24 mb-3" />
        <Skeleton className="h-20 w-full" style={{ borderRadius: 16 }} />
        <Skeleton className="h-20 w-full" style={{ borderRadius: 16 }} />
        <Skeleton className="h-20 w-full" style={{ borderRadius: 16 }} />
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>
    </main>
  )
}
