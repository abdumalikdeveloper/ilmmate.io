import {
  Skeleton,
  LeaderboardRowSkeleton,
} from '@/components/skeletons'

export default function LeaderboardLoading() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <div className="mb-8 space-y-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-1/2" />
      </div>
      <div className="flex gap-2 mb-6">
        <Skeleton className="h-8 w-28 rounded-pill" />
        <Skeleton className="h-8 w-28 rounded-pill" />
      </div>
      <div className="space-y-1">
        {Array.from({ length: 8 }).map((_, i) => (
          <LeaderboardRowSkeleton key={i} />
        ))}
      </div>
    </main>
  )
}
