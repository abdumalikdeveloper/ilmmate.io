/**
 * POST /api/auth/telegram/start
 *
 * Creates a fresh login request and returns { requestId, code, expiresAt,
 * deepLink }. The browser uses these to:
 *   - Show the 6-digit code to the user
 *   - Open the bot via `deepLink` so /start arrives pre-filled
 *   - Poll /status with `requestId`
 */

import { NextResponse } from 'next/server'
import { createTelegramLoginRequest } from '@ilmmate/auth/telegram'
import { serverEnv } from '@ilmmate/env/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST() {
  if (!serverEnv.TELEGRAM_BOT_TOKEN || !serverEnv.TELEGRAM_BOT_USERNAME) {
    return NextResponse.json(
      { error: 'Telegram bot not configured on the server' },
      { status: 503 },
    )
  }

  try {
    const { requestId, code, expiresAt } = await createTelegramLoginRequest()
    // Telegram start parameter must be alphanumeric, max 64 chars.
    // Our requestId is base64url ≤ 22 chars — safe.
    const deepLink = `https://t.me/${serverEnv.TELEGRAM_BOT_USERNAME}?start=login_${requestId}`

    return NextResponse.json({
      requestId,
      code,
      expiresAt: expiresAt.toISOString(),
      deepLink,
    })
  } catch (err) {
    console.error('telegram/start failed', err)
    return NextResponse.json(
      { error: 'Could not create login request' },
      { status: 500 },
    )
  }
}
