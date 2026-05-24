/**
 * Telegram bot OTP authentication.
 *
 * Flow:
 *   1. Web page POSTs /api/auth/telegram/start → creates a `telegramLoginRequest`
 *      with a random 6-digit code. Returns { requestId, code }.
 *   2. Web page polls /api/auth/telegram/status?requestId=...
 *   3. Meanwhile, user opens t.me/<bot>?start=login_<requestId> in Telegram.
 *   4. Telegram delivers /start with payload to our webhook
 *      (/api/telegram/webhook). The webhook handler reads the requestId,
 *      validates the request is fresh, creates/finds the user, and sets
 *      `verifiedUserId` on the request row.
 *   5. The web page's next poll sees `verifiedUserId` is set, requests
 *      /api/auth/telegram/consume which issues a session cookie and clears
 *      the request.
 *
 * Why not use Telegram Login Widget? It requires a real TLD-bearing domain
 * registered with BotFather (no localhost). Bot OTP works everywhere and
 * gives us full visual control over the modal UX.
 */

import { randomBytes, timingSafeEqual } from 'node:crypto'
import { db, eq, and, gt, isNull } from '@ilmmate/db'
import {
  telegramLoginRequest,
  telegramAccount,
  user as userTable,
} from '@ilmmate/db/schema'
import { serverEnv } from '@ilmmate/env/server'
import { auth } from './server'

const REQUEST_TTL_SECONDS = 10 * 60 // 10 minutes

// ─── Code generation ───
function generateCode(): string {
  // 6 digits, zero-padded. Random across full range.
  const n = Math.floor(Math.random() * 1_000_000)
  return n.toString().padStart(6, '0')
}

// ─── 1. Create login request ───
export async function createTelegramLoginRequest(): Promise<{
  requestId: string
  code: string
  expiresAt: Date
}> {
  // Loop to handle the (very rare) code collision among live requests
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateCode()
    const existing = await db.query.telegramLoginRequest.findFirst({
      where: and(
        eq(telegramLoginRequest.code, code),
        gt(telegramLoginRequest.expiresAt, new Date()),
        isNull(telegramLoginRequest.consumedAt),
      ),
    })
    if (existing) continue

    const requestId = randomBytes(16).toString('base64url')
    const expiresAt = new Date(Date.now() + REQUEST_TTL_SECONDS * 1000)

    await db.insert(telegramLoginRequest).values({
      id: requestId,
      code,
      expiresAt,
    })

    return { requestId, code, expiresAt }
  }
  throw new Error('Failed to allocate a unique login code; please retry')
}

// ─── 2. Look up a request by ID (web poll) ───
export async function getTelegramLoginRequest(requestId: string) {
  return db.query.telegramLoginRequest.findFirst({
    where: eq(telegramLoginRequest.id, requestId),
  })
}

// ─── 3. Webhook entry — bot received /start ───
type TelegramFrom = {
  id: number
  first_name?: string
  last_name?: string
  username?: string
  language_code?: string
}

export async function handleTelegramStart(
  requestId: string,
  from: TelegramFrom,
  photoUrl: string | null,
): Promise<{ ok: true; userId: string } | { ok: false; error: string }> {
  // 1. Validate request — must be fresh, not yet consumed
  const request = await db.query.telegramLoginRequest.findFirst({
    where: eq(telegramLoginRequest.id, requestId),
  })

  if (!request) return { ok: false, error: 'unknown_request' }
  if (request.consumedAt) return { ok: false, error: 'already_consumed' }
  if (request.expiresAt < new Date())
    return { ok: false, error: 'request_expired' }
  if (request.verifiedUserId) return { ok: true, userId: request.verifiedUserId }

  // 2. Find or create the telegram → user mapping
  const tgId = BigInt(from.id)
  const tgAccount = await db.query.telegramAccount.findFirst({
    where: eq(telegramAccount.telegramId, tgId),
  })

  let userId: string
  if (tgAccount) {
    userId = tgAccount.userId
    // Refresh metadata + last-seen
    await db
      .update(telegramAccount)
      .set({
        telegramUsername: from.username ?? null,
        firstName: from.first_name ?? null,
        lastName: from.last_name ?? null,
        photoUrl,
        languageCode: from.language_code ?? null,
        lastSeenAt: new Date(),
      })
      .where(eq(telegramAccount.telegramId, tgId))
  } else {
    // New user: create both user row and telegram_account row
    userId = randomBytes(12).toString('base64url')
    const fullName =
      [from.first_name, from.last_name].filter(Boolean).join(' ').trim() ||
      from.username ||
      'Foydalanuvchi'
    const username = await generateUniqueUsername(from)
    const syntheticEmail = `tg_${from.id}@telegram.local`
    const now = new Date()

    await db.insert(userTable).values({
      id: userId,
      email: syntheticEmail,
      emailVerified: false,
      name: fullName,
      image: photoUrl ?? null,
      username,
      tier: 'free',
      createdAt: now,
      updatedAt: now,
    })

    await db.insert(telegramAccount).values({
      id: randomBytes(12).toString('base64url'),
      userId,
      telegramId: tgId,
      telegramUsername: from.username ?? null,
      firstName: from.first_name ?? null,
      lastName: from.last_name ?? null,
      photoUrl,
      languageCode: from.language_code ?? null,
      linkedAt: now,
      lastSeenAt: now,
    })
  }

  // 3. Mark request as verified
  await db
    .update(telegramLoginRequest)
    .set({ verifiedUserId: userId })
    .where(eq(telegramLoginRequest.id, requestId))

  return { ok: true, userId }
}

// ─── 4. Consume request (web claims the session) ───
// Uses Better-Auth's internal session creator so the token is generated,
// stored and signed exactly the way auth.api.getSession expects.
export async function consumeTelegramLoginRequest(
  requestId: string,
): Promise<
  | { ok: true; sessionToken: string; expiresAt: Date; userId: string }
  | { ok: false; error: string }
> {
  const request = await db.query.telegramLoginRequest.findFirst({
    where: eq(telegramLoginRequest.id, requestId),
  })

  if (!request) return { ok: false, error: 'unknown_request' }
  if (!request.verifiedUserId) return { ok: false, error: 'not_yet_verified' }
  if (request.consumedAt) return { ok: false, error: 'already_consumed' }
  if (request.expiresAt < new Date())
    return { ok: false, error: 'request_expired' }

  // Use Better-Auth's internal adapter so the session row matches the
  // format auth.api.getSession knows how to read.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ctx = (auth as any).$context
  const resolvedCtx = await (typeof ctx === 'function' ? ctx() : ctx)
  const internalAdapter = resolvedCtx.internalAdapter

  const session = await internalAdapter.createSession(
    request.verifiedUserId,
    /* request */ undefined,
    /* dontRememberMe */ false,
  )

  if (!session?.token) {
    return { ok: false, error: 'session_creation_failed' }
  }

  // Mark the request consumed
  await db
    .update(telegramLoginRequest)
    .set({ consumedAt: new Date() })
    .where(eq(telegramLoginRequest.id, requestId))

  return {
    ok: true,
    sessionToken: session.token,
    expiresAt: new Date(session.expiresAt),
    userId: request.verifiedUserId,
  }
}

// ─── Webhook signature verification ───
// Telegram supports a "secret_token" header that gets echoed in every
// update. We compare it constant-time against our env-set value.
export function verifyWebhookSecret(headerValue: string | null): boolean {
  const expected = serverEnv.TELEGRAM_WEBHOOK_SECRET
  if (!expected) return false
  if (!headerValue) return false
  const a = Buffer.from(headerValue)
  const b = Buffer.from(expected)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

// ─── Username generation ───
async function generateUniqueUsername(from: TelegramFrom): Promise<string> {
  const candidates: string[] = []
  if (from.username) candidates.push(from.username.toLowerCase())
  if (from.first_name) {
    const slug = from.first_name
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
    if (slug && slug.length >= 3) candidates.push(slug)
  }
  candidates.push(`tg_${from.id}`)

  for (const base of candidates) {
    const safe = base.slice(0, 24).replace(/[^a-z0-9_]/g, '') || 'user'
    for (let i = 0; i < 50; i++) {
      const candidate = i === 0 ? safe : `${safe}${i}`
      const existing = await db.query.user.findFirst({
        where: eq(userTable.username, candidate),
        columns: { id: true },
      })
      if (!existing) return candidate
    }
  }
  return `tg_${Date.now().toString(36)}`
}
