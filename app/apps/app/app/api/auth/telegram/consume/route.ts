/**
 * POST /api/auth/telegram/consume
 * Body: { requestId }
 *
 * Creates a Better-Auth session and writes a session_token cookie signed
 * the way Better-Auth verifies it.
 *
 * Observed Better-Auth cookie (from an email/password login):
 *   L57xmWD2...HJX0.4KjtCC+buuqTkg/K6UVn68FN3BxSNsxg8l2+PBvZmkQ=
 *   → `${token}.${base64(HMAC-SHA256(token, secret))}`  (STANDARD base64)
 *
 * Node's createHmac(...).digest('base64') produces the identical bytes
 * to better-auth/utils' Web-Crypto HMAC. NextResponse.cookies.set encodes
 * the value once; Better-Auth decodes once on read. Match confirmed.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createHmac } from 'node:crypto'
import { consumeTelegramLoginRequest } from '@ilmmate/auth/telegram'
import { resolvePostLoginRedirect } from '@ilmmate/auth/post-login'
import { serverEnv } from '@ilmmate/env/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const SESSION_COOKIE_NAME = 'better-auth.session_token'

export async function POST(req: NextRequest) {
  let body: { requestId?: string } = {}
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  if (!body.requestId) {
    return NextResponse.json({ error: 'requestId required' }, { status: 400 })
  }

  const result = await consumeTelegramLoginRequest(body.requestId)
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 })
  }

  // Decide where the user should land based on onboarding state.
  const redirectTo = await resolvePostLoginRedirect(result.userId)

  const signature = createHmac('sha256', serverEnv.BETTER_AUTH_SECRET)
    .update(result.sessionToken)
    .digest('base64')
  const signedValue = `${result.sessionToken}.${signature}`

  const response = NextResponse.json({ ok: true, redirectTo })
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: signedValue,
    expires: result.expiresAt,
    httpOnly: true,
    secure: serverEnv.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    domain: serverEnv.SESSION_COOKIE_DOMAIN || undefined,
  })
  return response
}
