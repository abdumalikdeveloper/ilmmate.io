/**
 * Referral system — activation-gated.
 *
 * Flow:
 *   1. User opens /profile → server ensures they have a referral_code row
 *   2. User shares link `https://ilmmate.io/signup?ref=ABC123`
 *   3. Friend signs up → server creates `referral` row (status='pending')
 *   4. Friend uploads 1 material + reviews 5 cards → status flips to 'qualified',
 *      and inviter gets +100 Nur
 *
 * Limits:
 *   - Inviter can have at most 10 qualified referrals per month (anti-fraud)
 *   - Friend can be referred only ONCE (DB unique invitee_id constraint enforced
 *     via business logic — we check before insert)
 */

import { and, eq, gte, sql, type Db } from '@ilmmate/db'
import {
  referralCode,
  referral,
  document,
  flashcard,
  user,
  nurTransaction,
} from '@ilmmate/db/schema'

const MONTHLY_REFERRAL_LIMIT = 10

/** Generate a short, unambiguous code (no 0/O/1/I). */
function generateCode(length = 7): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  for (let i = 0; i < length; i++) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

/**
 * Get (or lazily create) a referral code for the user.
 * Returns the code string.
 */
export async function getOrCreateReferralCode(
  db: Db,
  userId: string,
): Promise<string> {
  // Check existing
  const existing = await db.query.referralCode.findFirst({
    where: eq(referralCode.ownerId, userId),
    columns: { code: true },
  })
  if (existing) return existing.code

  // Try a few times in case of collision
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateCode()
    try {
      await db.insert(referralCode).values({ code, ownerId: userId })
      return code
    } catch (err) {
      // PK collision — try again
      console.warn('[getOrCreateReferralCode] collision, retrying', err)
    }
  }
  throw new Error('Failed to generate unique referral code')
}

/**
 * Called when a new user signs up with `?ref=CODE`.
 * Returns true if the referral was registered.
 */
export async function registerReferralOnSignup(
  db: Db,
  code: string,
  newUserId: string,
): Promise<boolean> {
  // Resolve the code
  const codeRow = await db.query.referralCode.findFirst({
    where: eq(referralCode.code, code.toUpperCase()),
    columns: { ownerId: true },
  })
  if (!codeRow) return false
  if (codeRow.ownerId === newUserId) {
    // Self-referral attempt — silently ignore
    return false
  }

  // Check if this invitee was already referred
  const existing = await db.query.referral.findFirst({
    where: eq(referral.inviteeId, newUserId),
    columns: { id: true },
  })
  if (existing) return false

  await db.insert(referral).values({
    inviterId: codeRow.ownerId,
    inviteeId: newUserId,
    code: code.toUpperCase(),
    status: 'pending',
  })
  return true
}

/**
 * Check if a user has qualified as a referral and pay out the inviter.
 * Call this after material upload / card review — fire-and-forget.
 *
 * Qualification: 1 material uploaded + 5 cards reviewed.
 */
export async function checkAndQualifyReferral(
  db: Db,
  userId: string,
): Promise<void> {
  // Is there a pending referral for this user?
  const ref = await db.query.referral.findFirst({
    where: and(eq(referral.inviteeId, userId), eq(referral.status, 'pending')),
    columns: { id: true, inviterId: true },
  })
  if (!ref) return // not referred, or already qualified

  // Check activation criteria
  const materialsCountRow = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(document)
    .where(
      and(
        eq(document.userId, userId),
        sql`${document.deletedAt} IS NULL`,
      ),
    )
  const materialsCount = materialsCountRow[0]?.count ?? 0

  const reviewedCountRow = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(flashcard)
    .where(
      and(
        eq(flashcard.userId, userId),
        sql`${flashcard.lastReviewedAt} IS NOT NULL`,
      ),
    )
  const reviewedCount = reviewedCountRow[0]?.count ?? 0

  if (materialsCount < 1 || reviewedCount < 5) return

  // Check monthly limit on inviter
  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)
  const monthlyCountRow = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(referral)
    .where(
      and(
        eq(referral.inviterId, ref.inviterId),
        eq(referral.status, 'qualified'),
        gte(referral.qualifiedAt, monthStart),
      ),
    )
  const monthlyCount = monthlyCountRow[0]?.count ?? 0
  if (monthlyCount >= MONTHLY_REFERRAL_LIMIT) {
    // Cap reached — still flip status (so we don't keep checking) but no bonus
    await db
      .update(referral)
      .set({ status: 'qualified', qualifiedAt: new Date() })
      .where(eq(referral.id, ref.id))
    return
  }

  // Flip status and award Nur (+100 to inviter)
  await db
    .update(referral)
    .set({ status: 'qualified', qualifiedAt: new Date() })
    .where(eq(referral.id, ref.id))

  // Award Nur — use a custom path that bypasses daily cap
  // (referral bonus is rare and earned)
  try {
    // We use a raw direct insert to skip awardNur's spam checks,
    // since referrals have their own limit logic above.
    await db.transaction(async (tx) => {
      const u = await tx.query.user.findFirst({
        where: eq(user.id, ref.inviterId),
        columns: { nurBalance: true },
      })
      const newBalance = (u?.nurBalance ?? 0) + 100

      // Direct ledger insert (bypassing awardNur's caps for referrals)
      await tx.insert(nurTransaction).values({
        userId: ref.inviterId,
        delta: 100,
        reason: 'referral_qualified',
        refType: 'referral',
        refId: ref.id,
      })
      await tx
        .update(user)
        .set({ nurBalance: newBalance })
        .where(eq(user.id, ref.inviterId))
    })
  } catch (err) {
    console.error('[checkAndQualifyReferral] award error:', err)
  }
}

/**
 * Stats for the user's profile page — how many invites have qualified.
 */
export async function getReferralStats(
  db: Db,
  userId: string,
): Promise<{ pending: number; qualified: number; nurEarned: number }> {
  const pendingRow = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(referral)
    .where(
      and(eq(referral.inviterId, userId), eq(referral.status, 'pending')),
    )
  const qualifiedRow = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(referral)
    .where(
      and(eq(referral.inviterId, userId), eq(referral.status, 'qualified')),
    )
  return {
    pending: pendingRow[0]?.count ?? 0,
    qualified: qualifiedRow[0]?.count ?? 0,
    nurEarned: (qualifiedRow[0]?.count ?? 0) * 100,
  }
}
