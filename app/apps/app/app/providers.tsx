'use client'

/**
 * Top-level providers for the app.
 *
 * Mounts:
 *  - QueryClientProvider (React Query)
 *  - tRPC client provider (linked to /api/trpc)
 *  - <Toaster /> for toast notifications
 *  - Sets Zod's global error map to Uzbek
 *
 * Used in app/layout.tsx as <Providers>{children}</Providers>.
 */

import { useState, type ReactNode } from 'react'
import { z } from 'zod'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { httpBatchLink } from '@trpc/client'
import superjson from 'superjson'
import { Toaster } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { uzErrorMap } from '@/lib/zod-uz'
import { ThemeProvider } from '@/components/theme-provider'

// Apply Zod's Uzbek error map globally (runs once on module load)
z.setErrorMap(uzErrorMap)

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000, // 30s — keep data fresh without over-fetching
            refetchOnWindowFocus: false,
          },
        },
      }),
  )

  const [trpcClient] = useState(() =>
    trpc.createClient({
      links: [
        httpBatchLink({
          url: '/api/trpc',
          transformer: superjson,
        }),
      ],
    }),
  )

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          {children}
          <Toaster />
        </ThemeProvider>
      </QueryClientProvider>
    </trpc.Provider>
  )
}
