/**
 * GET /api/auth/telegram/status?requestId=...
 *
 * Polled by the browser every ~2s while the user is in Telegram.
 * Returns:
 *   - { status: 'pending' } if not yet verified
 *   - { status: 'verified' } once the bot has confirmed the user;
 *     browser should immediately POST /consume
 *   - { status: 'expired' } if the 10-minute window passed
 *   - { status: 'unknown' } if requestId not found
 */

import { NextRequest, NextResponse } from 'next/server'
import { getTelegramLoginRequest } from '@ilmmate/auth/telegram'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const requestId = req.nextUrl.searchParams.get('requestId')
  if (!requestId) {
    return NextResponse.json({ error: 'requestId required' }, { status: 400 })
  }

  const request = await getTelegramLoginRequest(requestId)
  if (!request) return NextResponse.json({ status: 'unknown' })
  if (request.consumedAt) return NextResponse.json({ status: 'consumed' })
  if (request.expiresAt < new Date())
    return NextResponse.json({ status: 'expired' })
  if (request.verifiedUserId) return NextResponse.json({ status: 'verified' })
  return NextResponse.json({ status: 'pending' })
}
