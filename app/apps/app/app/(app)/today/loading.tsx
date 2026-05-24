import { Skeleton } from '@/components/skeletons'

export default function TodayLoading() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <div className="space-y-3 mb-8">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </div>
      <Skeleton className="h-80 w-full" style={{ borderRadius: 20 }} />
    </main>
  )
}
