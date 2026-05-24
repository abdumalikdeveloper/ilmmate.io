/**
 * Better-Auth route handler.
 *
 * Catches every `/api/auth/*` request and routes it through Better-Auth's
 * internal handler. The library handles sign-up, sign-in, sign-out,
 * session refresh, OAuth callbacks, and password reset endpoints.
 */

import { auth } from '@ilmmate/auth/server'
import { toNextJsHandler } from 'better-auth/next-js'

export const { POST, GET } = toNextJsHandler(auth.handler)
