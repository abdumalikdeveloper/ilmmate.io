import {
  Skeleton,
  MaterialCardSkeleton,
} from '@/components/skeletons'

export default function ExploreLoading() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <div className="mb-8 space-y-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-1/2" />
      </div>
      <div className="flex gap-2 mb-6">
        <Skeleton className="h-8 w-20 rounded-pill" />
        <Skeleton className="h-8 w-24 rounded-pill" />
        <Skeleton className="h-8 w-20 rounded-pill" />
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        <MaterialCardSkeleton />
        <MaterialCardSkeleton />
        <MaterialCardSkeleton />
        <MaterialCardSkeleton />
      </div>
    </main>
  )
}
