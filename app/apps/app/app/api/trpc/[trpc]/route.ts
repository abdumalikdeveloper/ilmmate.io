/**
 * tRPC catch-all route handler.
 *
 * Forwards every `/api/trpc/*` request to the appRouter via tRPC's
 * Fetch adapter. Compatible with Edge runtime and Node runtime.
 */

import { fetchRequestHandler } from '@trpc/server/adapters/fetch'
import { appRouter, createTRPCContext } from '@ilmmate/api'

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: '/api/trpc',
    req,
    router: appRouter,
    createContext: () => createTRPCContext({ headers: req.headers }),
    onError({ error, path }) {
      // Server-side log — visible in Vercel logs / docker logs locally
      if (process.env.NODE_ENV !== 'production') {
        console.error(`[tRPC] ${path ?? '<no-path>'}:`, error.message)
      }
    },
  })

export { handler as GET, handler as POST }
