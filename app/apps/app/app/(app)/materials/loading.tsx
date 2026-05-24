import {
  Skeleton,
  MaterialCardSkeleton,
} from '@/components/skeletons'

export default function MaterialsLoading() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <div className="mb-8 space-y-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-1/2" />
      </div>
      <div className="space-y-2">
        <MaterialCardSkeleton />
        <MaterialCardSkeleton />
        <MaterialCardSkeleton />
        <MaterialCardSkeleton />
      </div>
    </main>
  )
}
