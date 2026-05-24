import { Skeleton } from '@/components/skeletons'

export default function FeedLoading() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <div className="mb-8 space-y-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton
            key={i}
            className="h-20 w-full"
            style={{ borderRadius: 16 }}
          />
        ))}
      </div>
    </main>
  )
}
