'use client'

/**
 * tRPC React client setup.
 *
 * Used by the `<TRPCProvider>` component (in providers.tsx) and any component
 * that calls `trpc.foo.bar.useQuery()`.
 */

import { createTRPCReact } from '@trpc/react-query'
import type { AppRouter } from '@ilmmate/api'

export const trpc = createTRPCReact<AppRouter>()
