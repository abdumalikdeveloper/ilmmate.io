/**
 * tRPC v11 setup — context, init, procedures.
 *
 * Context: { db, session, headers }. Session is null for unauthenticated requests.
 *
 * Procedures:
 *  - publicProcedure: anyone can call
 *  - protectedProcedure: requires a session (throws UNAUTHORIZED otherwise)
 *
 * The context is created per-request from the Fetch Request object,
 * which works for both Next.js App Router route handlers and edge runtimes.
 */

import { initTRPC, TRPCError } from '@trpc/server'
import superjson from 'superjson'
import { ZodError } from 'zod'
import { auth, type Session } from '@ilmmate/auth/server'
import { db } from '@ilmmate/db'

// ─── Context ───

export async function createTRPCContext(opts: { headers: Headers }) {
  // Better-Auth reads the session cookie from headers
  const session = await auth.api.getSession({ headers: opts.headers })

  return {
    db,
    session: session as Session | null,
    headers: opts.headers,
  }
}

export type Context = Awaited<ReturnType<typeof createTRPCContext>>

// ─── Init ───

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    }
  },
})

// ─── Reusable ───

export const router = t.router
export const middleware = t.middleware
export const createCallerFactory = t.createCallerFactory

// ─── Procedures ───

export const publicProcedure = t.procedure

const requireAuth = t.middleware(({ ctx, next }) => {
  if (!ctx.session?.user) {
    throw new TRPCError({ code: 'UNAUTHORIZED' })
  }
  return next({
    ctx: {
      ...ctx,
      // Narrow session type — guaranteed non-null in protected procedures
      session: ctx.session,
      user: ctx.session.user,
    },
  })
})

export const protectedProcedure = t.procedure.use(requireAuth)
