import { PageSkeleton } from '@/components/skeletons'

/**
 * Default loading state for all (app) routes.
 *
 * Shown by Next.js automatically via Suspense when:
 *  - A route is being compiled for the first time (dev mode)
 *  - A server component is fetching data
 *  - User navigates to a route not yet in the client cache
 *
 * Renders the page-level skeleton (title strip + cards) inside the
 * same content frame as real pages, so layout doesn't shift on commit.
 */
export default function AppLoading() {
  return (
    <main className="mx-auto max-w-4xl px-6 lg:px-8 py-8 lg:py-10">
      <PageSkeleton />
    </main>
  )
}
