/**
 * Telegram notifications.
 *
 * Sends messages to users who linked their Telegram account. Used for:
 *   - Achievement messages (new level / badge)
 *   - Buddy request alerts
 *   - Daily review reminders (scheduler)
 *   - Streak-at-risk reminders (scheduler)
 *   - Weekly reports (scheduler)
 *
 * In a private chat, Telegram's chat_id equals the user's telegram_id, so we
 * use the stored telegramId as the chat target. Messages are best-effort:
 * failures are logged, never thrown, so they don't break the calling flow.
 */

import { db, eq } from '@ilmmate/db'
import { telegramAccount } from '@ilmmate/db/schema'
import { serverEnv } from '@ilmmate/env/server'

const TELEGRAM_API = 'https://api.telegram.org'

/** Base URL for deep links in messages (app, not marketing site). */
function appUrl(): string {
  return serverEnv.BETTER_AUTH_URL ?? 'http://localhost:3001'
}

/** Send a raw HTML message to a Telegram chat id. Best-effort. */
export async function sendTelegramMessage(
  chatId: bigint | number | string,
  text: string,
  opts?: { buttonText?: string; buttonUrl?: string },
): Promise<boolean> {
  if (!serverEnv.TELEGRAM_BOT_TOKEN) return false
  try {
    const body: Record<string, unknown> = {
      chat_id: chatId.toString(),
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }
    if (opts?.buttonText && opts.buttonUrl) {
      body.reply_markup = {
        inline_keyboard: [[{ text: opts.buttonText, url: opts.buttonUrl }]],
      }
    }
    const res = await fetch(
      `${TELEGRAM_API}/bot${serverEnv.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
    )
    return res.ok
  } catch (err) {
    console.error('[telegram notify] sendMessage failed', err)
    return false
  }
}

/**
 * Resolve a user's linked Telegram chat id (their telegramId), or null if
 * they haven't connected Telegram.
 */
export async function getUserTelegramChatId(
  userId: string,
): Promise<bigint | null> {
  const row = await db.query.telegramAccount.findFirst({
    where: eq(telegramAccount.userId, userId),
    columns: { telegramId: true },
  })
  return row?.telegramId ?? null
}

/** Send a notification to a user by userId (no-op if not linked). */
export async function notifyUser(
  userId: string,
  text: string,
  opts?: { buttonText?: string; buttonUrl?: string },
): Promise<boolean> {
  const chatId = await getUserTelegramChatId(userId)
  if (!chatId) return false
  return sendTelegramMessage(chatId, text, opts)
}

// ─── Specific notification builders ───

/** New Nur level reached. */
export async function notifyLevelUp(
  userId: string,
  levelName: string,
): Promise<void> {
  await notifyUser(
    userId,
    `🌟 <b>Tabriklaymiz!</b>\n\nSiz endi <b>${levelName}</b> darajasidasiz. Davom eting — har bir qadam sizni oldinga olib boradi.`,
    { buttonText: 'Bosh sahifa', buttonUrl: `${appUrl()}/dashboard` },
  )
}

/** New badge unlocked. */
export async function notifyBadge(
  userId: string,
  badgeName: string,
): Promise<void> {
  await notifyUser(
    userId,
    `🏅 <b>Yangi nishon!</b>\n\nSiz <b>${badgeName}</b> nishonini qo'lga kiritdingiz.`,
    { buttonText: 'Yutuqlarim', buttonUrl: `${appUrl()}/dashboard` },
  )
}

/** Buddy request received. fromUserId is looked up for a display name. */
export async function notifyBuddyRequest(
  toUserId: string,
  fromUserId: string,
): Promise<void> {
  const { user } = await import('@ilmmate/db/schema')
  const sender = await db.query.user.findFirst({
    where: eq(user.id, fromUserId),
    columns: { username: true, name: true },
  })
  const fromName = sender?.username ?? sender?.name ?? 'Kimdir'
  await notifyUser(
    toUserId,
    `🤝 <b>${fromName}</b> sizga xabar yozdi.`,
    { buttonText: 'Ko\u2018rish', buttonUrl: `${appUrl()}/messages` },
  )
}

/** Daily review reminder: N cards due today. */
export async function notifyDailyReview(
  userId: string,
  dueCount: number,
): Promise<void> {
  await notifyUser(
    userId,
    `📚 Bugun takrorlash uchun <b>${dueCount} ta karta</b> tayyor. Bir necha daqiqa ajrating — bilim mustahkamlanadi.`,
    { buttonText: 'Takrorlash', buttonUrl: `${appUrl()}/today` },
  )
}

/** Streak-at-risk reminder. */
export async function notifyStreakAtRisk(
  userId: string,
  streakDays: number,
): Promise<void> {
  await notifyUser(
    userId,
    `🔥 <b>${streakDays} kunlik</b> ketma-ketligingiz xavf ostida! Bugun o'rganmasangiz, zanjir uziladi.`,
    { buttonText: 'Davom etish', buttonUrl: `${appUrl()}/today` },
  )
}

/** Weekly report. */
export async function notifyWeeklyReport(
  userId: string,
  stats: { cardsReviewed: number; minutesStudied: number; nurEarned: number },
): Promise<void> {
  await notifyUser(
    userId,
    `📊 <b>Haftalik hisobot</b>\n\n• Takrorlangan kartalar: <b>${stats.cardsReviewed}</b>\n• O'rganish vaqti: <b>${stats.minutesStudied} daqiqa</b>\n• Yig'ilgan Nur: <b>${stats.nurEarned}</b>\n\nAjoyib hafta bo'ldi! Davom eting.`,
    { buttonText: 'Bosh sahifa', buttonUrl: `${appUrl()}/dashboard` },
  )
}
