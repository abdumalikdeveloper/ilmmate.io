/**
 * POST /api/telegram/webhook
 *
 * Telegram bot updates land here. Handles:
 *   - /start login_<id> — OTP login flow (auth)
 *   - Reply-keyboard buttons (Material qo'shish / Fikr bildirish)
 *   - Free text & files → pending capture → confirm → create material
 *   - /fikr feedback → forwarded to admin; admin replies relay back to user
 *   - Inline button callbacks (confirm/cancel capture)
 *
 * Security: verifies Telegram's secret_token header.
 */

import { NextRequest, NextResponse } from 'next/server'
import {
  handleTelegramStart,
  verifyWebhookSecret,
} from '@ilmmate/auth/telegram'
import { serverEnv } from '@ilmmate/env/server'
import { db, eq } from '@ilmmate/db'
import {
  telegramAccount,
  telegramPendingCapture,
  telegramFeedback,
  document,
} from '@ilmmate/db/schema'
import { randomUUID } from 'node:crypto'
import {
  generateObjectKey,
  putObject,
  ALLOWED_FILE_TYPES,
} from '@ilmmate/storage'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const TELEGRAM_API = 'https://api.telegram.org'

// ─── Types ───
type TgUser = {
  id: number
  is_bot?: boolean
  first_name?: string
  last_name?: string
  username?: string
  language_code?: string
}
type TgDocument = {
  file_id: string
  file_name?: string
  mime_type?: string
  file_size?: number
}
type TgAudio = { file_id: string; mime_type?: string; file_size?: number; file_name?: string }
type TgVoice = { file_id: string; mime_type?: string; file_size?: number }
type TelegramMessage = {
  message_id: number
  from?: TgUser
  chat: { id: number; type: string }
  date: number
  text?: string
  caption?: string
  document?: TgDocument
  audio?: TgAudio
  voice?: TgVoice
  photo?: Array<{ file_id: string; file_size?: number }>
  reply_to_message?: { message_id: number }
}
type TgCallbackQuery = {
  id: string
  from: TgUser
  message?: TelegramMessage
  data?: string
}
type TelegramUpdate = {
  update_id: number
  message?: TelegramMessage
  callback_query?: TgCallbackQuery
}

// ─── Telegram API helpers ───
type ReplyButton = { text: string }
type InlineButton = { text: string; callback_data?: string; url?: string }

async function sendMessage(
  chatId: number,
  text: string,
  opts?: {
    replyKeyboard?: ReplyButton[][]
    inlineKeyboard?: InlineButton[][]
    replyTo?: number
  },
): Promise<number | null> {
  if (!serverEnv.TELEGRAM_BOT_TOKEN) return null
  try {
    const body: Record<string, unknown> = {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }
    if (opts?.replyKeyboard) {
      body.reply_markup = {
        keyboard: opts.replyKeyboard,
        resize_keyboard: true,
        is_persistent: true,
      }
    }
    if (opts?.inlineKeyboard) {
      body.reply_markup = { inline_keyboard: opts.inlineKeyboard }
    }
    if (opts?.replyTo) body.reply_to_message_id = opts.replyTo

    const res = await fetch(
      `${TELEGRAM_API}/bot${serverEnv.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
    )
    const json = (await res.json()) as { ok?: boolean; result?: { message_id?: number } }
    return json.result?.message_id ?? null
  } catch (err) {
    console.error('telegram sendMessage failed', err)
    return null
  }
}

async function answerCallback(callbackId: string, text?: string) {
  if (!serverEnv.TELEGRAM_BOT_TOKEN) return
  try {
    await fetch(
      `${TELEGRAM_API}/bot${serverEnv.TELEGRAM_BOT_TOKEN}/answerCallbackQuery`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callback_query_id: callbackId, text }),
      },
    )
  } catch (err) {
    console.error('answerCallback failed', err)
  }
}

async function fetchUserPhoto(userId: number): Promise<string | null> {
  if (!serverEnv.TELEGRAM_BOT_TOKEN) return null
  try {
    const photosRes = await fetch(
      `${TELEGRAM_API}/bot${serverEnv.TELEGRAM_BOT_TOKEN}/getUserProfilePhotos?user_id=${userId}&limit=1`,
    )
    const photos = (await photosRes.json()) as {
      ok?: boolean
      result?: { photos?: Array<Array<{ file_id: string }>> }
    }
    if (!photos.ok || !photos.result?.photos?.[0]?.[0]?.file_id) return null
    const fileId = photos.result.photos[0]![0]!.file_id
    const fileRes = await fetch(
      `${TELEGRAM_API}/bot${serverEnv.TELEGRAM_BOT_TOKEN}/getFile?file_id=${fileId}`,
    )
    const fileData = (await fileRes.json()) as {
      ok?: boolean
      result?: { file_path?: string }
    }
    if (!fileData.ok || !fileData.result?.file_path) return null
    return `${TELEGRAM_API}/file/bot${serverEnv.TELEGRAM_BOT_TOKEN}/${fileData.result.file_path}`
  } catch {
    return null
  }
}

/** Download a Telegram file (by file_id) into a Buffer. */
async function downloadTelegramFile(
  fileId: string,
): Promise<{ buffer: Buffer; filePath: string } | null> {
  if (!serverEnv.TELEGRAM_BOT_TOKEN) return null
  try {
    const fileRes = await fetch(
      `${TELEGRAM_API}/bot${serverEnv.TELEGRAM_BOT_TOKEN}/getFile?file_id=${fileId}`,
    )
    const fileData = (await fileRes.json()) as {
      ok?: boolean
      result?: { file_path?: string }
    }
    if (!fileData.ok || !fileData.result?.file_path) return null
    const filePath = fileData.result.file_path
    const dl = await fetch(
      `${TELEGRAM_API}/file/bot${serverEnv.TELEGRAM_BOT_TOKEN}/${filePath}`,
    )
    const arrayBuf = await dl.arrayBuffer()
    return { buffer: Buffer.from(arrayBuf), filePath }
  } catch (err) {
    console.error('downloadTelegramFile failed', err)
    return null
  }
}

// ─── Reply keyboard ───
const MAIN_KEYBOARD: ReplyButton[][] = [
  [{ text: '➕ Material qo\u2019shish' }],
  [{ text: '💬 Fikr bildirish' }],
]

const BTN_ADD = '➕ Material qo\u2019shish'
const BTN_FEEDBACK = '💬 Fikr bildirish'

// ─── Constants for sourceType detection ───
function mimeToSourceType(mime: string): string | null {
  const info = (ALLOWED_FILE_TYPES as Record<string, { ext: string }>)[mime]
  return info?.ext ?? null
}

// ─── Core handlers ───

/** Resolve the linked ilmmate user for a Telegram sender. */
async function findLinkedUser(telegramId: number) {
  return db.query.telegramAccount.findFirst({
    where: eq(telegramAccount.telegramId, BigInt(telegramId)),
    columns: { userId: true },
  })
}

/** Show the confirm/cancel inline buttons for a pending capture. */
async function askConfirm(chatId: number, summary: string) {
  await sendMessage(
    chatId,
    `Buni materiallaringizga qo\u2019shaymi?\n\n<i>${summary}</i>`,
    {
      inlineKeyboard: [
        [
          { text: '✅ Ha, qo\u2019shish', callback_data: 'cap_confirm' },
          { text: '❌ Yo\u2019q', callback_data: 'cap_cancel' },
        ],
      ],
    },
  )
}

/** Store a pending text capture and ask to confirm. */
async function stashTextCapture(
  telegramId: number,
  userId: string,
  chatId: number,
  text: string,
) {
  const title = text.slice(0, 60).replace(/\n/g, ' ')
  await db
    .insert(telegramPendingCapture)
    .values({
      id: randomUUID(),
      telegramId: BigInt(telegramId),
      userId,
      kind: 'text',
      title,
      rawText: text,
    })
    .onConflictDoUpdate({
      target: telegramPendingCapture.telegramId,
      set: { kind: 'text', title, rawText: text, fileId: null, fileName: null, mimeType: null, createdAt: new Date() },
    })
  await askConfirm(chatId, title + (text.length > 60 ? '…' : ''))
}

/** Store a pending file capture and ask to confirm. */
async function stashFileCapture(
  telegramId: number,
  userId: string,
  chatId: number,
  file: { fileId: string; fileName: string; mimeType: string },
) {
  await db
    .insert(telegramPendingCapture)
    .values({
      id: randomUUID(),
      telegramId: BigInt(telegramId),
      userId,
      kind: 'file',
      title: file.fileName,
      fileId: file.fileId,
      fileName: file.fileName,
      mimeType: file.mimeType,
      rawText: null,
    })
    .onConflictDoUpdate({
      target: telegramPendingCapture.telegramId,
      set: { kind: 'file', title: file.fileName, fileId: file.fileId, fileName: file.fileName, mimeType: file.mimeType, rawText: null, createdAt: new Date() },
    })
  await askConfirm(chatId, `📎 ${file.fileName}`)
}

/** Confirm: turn the pending capture into a real document. */
async function confirmCapture(telegramId: number, chatId: number) {
  const pending = await db.query.telegramPendingCapture.findFirst({
    where: eq(telegramPendingCapture.telegramId, BigInt(telegramId)),
  })
  if (!pending) {
    await sendMessage(chatId, "Saqlangan material topilmadi. Qaytadan yuboring.")
    return
  }

  try {
    if (pending.kind === 'text' && pending.rawText) {
      await db.insert(document).values({
        userId: pending.userId,
        title: pending.title,
        sourceType: 'text',
        rawText: pending.rawText,
        status: 'ready',
        metadata: {
          pageCount: 1,
          approxTokens: Math.ceil(pending.rawText.length / 4),
          source: 'telegram',
        },
      })
      await db
        .delete(telegramPendingCapture)
        .where(eq(telegramPendingCapture.telegramId, BigInt(telegramId)))
      await sendMessage(
        chatId,
        "Material qo\u2019shildi! ✅\nSaytda undan fleshkarta, test va xulosa yaratishingiz mumkin.",
        { replyKeyboard: MAIN_KEYBOARD },
      )
    } else if (pending.kind === 'file' && pending.fileId && pending.mimeType) {
      const sourceType = mimeToSourceType(pending.mimeType)
      if (!sourceType) {
        await sendMessage(chatId, "Bu fayl turi qo\u2019llab-quvvatlanmaydi.")
        return
      }
      await sendMessage(chatId, "Fayl yuklanmoqda… ⏳")
      const dl = await downloadTelegramFile(pending.fileId)
      if (!dl) {
        await sendMessage(chatId, "Faylni yuklab bo\u2019lmadi. Qaytadan urinib ko\u2019ring.")
        return
      }
      const key = generateObjectKey(pending.userId, pending.fileName ?? `file.${sourceType}`)
      await putObject(key, dl.buffer, pending.mimeType)

      // Create document in 'queued'; the app's confirmUpload pipeline handles
      // extraction. We mirror its logic minimally: create as queued, set r2Key.
      const [doc] = await db
        .insert(document)
        .values({
          userId: pending.userId,
          title: pending.title.replace(/\.[^/.]+$/, ''),
          sourceType,
          r2Key: key,
          sizeBytes: dl.buffer.length,
          status: 'queued',
        })
        .returning({ id: document.id })

      await db
        .delete(telegramPendingCapture)
        .where(eq(telegramPendingCapture.telegramId, BigInt(telegramId)))

      // Kick off extraction via the app's own confirmUpload tRPC would need a
      // session; instead, do extraction inline here for the supported types.
      await extractAndFinalize(doc!.id, key, sourceType, pending.mimeType)

      await sendMessage(
        chatId,
        "Fayl qo\u2019shildi! ✅\nSaytda undan fleshkarta, test va xulosa yaratishingiz mumkin.",
        { replyKeyboard: MAIN_KEYBOARD },
      )
    }
  } catch (err) {
    console.error('[confirmCapture]', err)
    await sendMessage(chatId, "Xatolik yuz berdi. Birozdan keyin urinib ko\u2019ring.")
  }
}

/** Extract text from an uploaded file and mark the document ready. */
async function extractAndFinalize(
  documentId: string,
  key: string,
  sourceType: string,
  mimeType: string,
) {
  try {
    await db
      .update(document)
      .set({ status: 'processing', updatedAt: new Date() })
      .where(eq(document.id, documentId))

    let text = ''
    if (sourceType === 'pdf' || sourceType === 'docx' || sourceType === 'pptx') {
      const { extractFromR2 } = await import('@ilmmate/processing')
      const r = await extractFromR2({ key, sourceType: sourceType as 'pdf' | 'docx' | 'pptx' })
      text = r.text
    } else if (sourceType === 'png' || sourceType === 'jpg' || sourceType === 'webp') {
      const { fetchObject } = await import('@ilmmate/storage')
      const { extractTextFromImage } = await import('@ilmmate/ai')
      const buf = await fetchObject(key)
      const r = await extractTextFromImage(buf, mimeType as 'image/png' | 'image/jpeg' | 'image/webp')
      text = r.text
    } else if (['mp3', 'wav', 'm4a', 'ogg', 'weba'].includes(sourceType)) {
      const { fetchObject } = await import('@ilmmate/storage')
      const { transcribeAudio } = await import('@ilmmate/ai')
      const buf = await fetchObject(key)
      const r = await transcribeAudio(buf, mimeType as 'audio/mpeg')
      text = r.text
    }

    await db
      .update(document)
      .set({
        status: 'ready',
        rawText: text,
        metadata: { pageCount: 1, approxTokens: Math.ceil(text.length / 4), source: 'telegram' },
        updatedAt: new Date(),
      })
      .where(eq(document.id, documentId))
  } catch (err) {
    console.error('[extractAndFinalize]', err)
    await db
      .update(document)
      .set({
        status: 'failed',
        metadata: { error: "Matn ajratib bo'lmadi." },
        updatedAt: new Date(),
      })
      .where(eq(document.id, documentId))
  }
}

/** Cancel a pending capture. */
async function cancelCapture(telegramId: number, chatId: number) {
  await db
    .delete(telegramPendingCapture)
    .where(eq(telegramPendingCapture.telegramId, BigInt(telegramId)))
  await sendMessage(chatId, "Bekor qilindi.", { replyKeyboard: MAIN_KEYBOARD })
}

/** Forward feedback to admin and remember the thread for replies. */
async function sendFeedbackToAdmin(from: TgUser, feedback: string, userChatId: number) {
  const adminId = serverEnv.TELEGRAM_ALERTS_CHAT_ID
  if (adminId) {
    const who = from.username ? `@${from.username}` : `${from.first_name ?? ''} (${from.id})`
    const adminMsgId = await sendMessage(
      Number(adminId),
      `💬 <b>Yangi fikr</b>\nKimdan: ${who}\n\n${feedback}\n\n<i>Javob yozish uchun shu xabarga reply qiling.</i>`,
    )
    if (adminMsgId) {
      await db
        .insert(telegramFeedback)
        .values({
          id: randomUUID(),
          adminMessageId: adminMsgId,
          fromTelegramId: BigInt(from.id),
        })
        .onConflictDoNothing()
    }
  }
  await sendMessage(userChatId, "Rahmat! Fikringiz qabul qilindi. 🙏", {
    replyKeyboard: MAIN_KEYBOARD,
  })
}

/** If the admin replied to a forwarded feedback message, relay it. */
async function maybeRelayAdminReply(msg: TelegramMessage): Promise<boolean> {
  const adminId = serverEnv.TELEGRAM_ALERTS_CHAT_ID
  if (!adminId || !msg.from || String(msg.from.id) !== String(adminId)) return false
  if (!msg.reply_to_message || !msg.text) return false

  const mapping = await db.query.telegramFeedback.findFirst({
    where: eq(telegramFeedback.adminMessageId, msg.reply_to_message.message_id),
  })
  if (!mapping) return false

  await sendMessage(
    Number(mapping.fromTelegramId),
    `✉️ <b>ilmmate jamoasidan javob:</b>\n\n${msg.text}`,
  )
  await sendMessage(Number(adminId), "Javob yuborildi ✅")
  return true
}

export async function POST(req: NextRequest) {
  const secretHeader = req.headers.get('x-telegram-bot-api-secret-token')
  if (!verifyWebhookSecret(secretHeader)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  let update: TelegramUpdate
  try {
    update = (await req.json()) as TelegramUpdate
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  // ─── Callback queries (inline buttons) ───
  if (update.callback_query) {
    const cb = update.callback_query
    const chatId = cb.message?.chat.id ?? cb.from.id
    await answerCallback(cb.id)
    if (cb.data === 'cap_confirm') {
      await confirmCapture(cb.from.id, chatId)
    } else if (cb.data === 'cap_cancel') {
      await cancelCapture(cb.from.id, chatId)
    }
    return NextResponse.json({ ok: true })
  }

  const msg = update.message
  if (!msg || !msg.from) {
    return NextResponse.json({ ok: true })
  }

  // ─── Admin reply to feedback ───
  if (await maybeRelayAdminReply(msg)) {
    return NextResponse.json({ ok: true })
  }

  // ─── /start login flow ───
  if (msg.text) {
    const startMatch = msg.text.match(/^\/start(?:\s+(.+))?$/)
    if (startMatch) {
      const payload = startMatch[1]?.trim() ?? ''
      const loginMatch = payload.match(/^login_(.+)$/)
      if (!loginMatch) {
        await sendMessage(
          msg.chat.id,
          "Salom va xush kelibsiz! 👋\n\nMen <b>ilmmate</b> botiman. Quyidagi tugmalardan foydalaning yoki saytda <b>Telegram orqali kirish</b> tugmasini bosing.",
          { replyKeyboard: MAIN_KEYBOARD },
        )
        return NextResponse.json({ ok: true })
      }
      const requestId = loginMatch[1]!
      const photoUrl = await fetchUserPhoto(msg.from.id)
      const result = await handleTelegramStart(requestId, msg.from, photoUrl)
      if (result.ok) {
        await sendMessage(
          msg.chat.id,
          "Tasdiqlandi! ✅\nBrauzeringizga qaytib, kirish tugashini kuting.",
          { replyKeyboard: MAIN_KEYBOARD },
        )
      } else if (result.error === 'request_expired') {
        await sendMessage(msg.chat.id, "Vaqt tugadi. Saytda qaytadan urinib ko\u2019ring.")
      } else if (result.error === 'already_consumed') {
        await sendMessage(msg.chat.id, "Bu kirish allaqachon yakunlangan.")
      } else {
        await sendMessage(msg.chat.id, "Noma\u2019lum so\u2019rov. Saytda qaytadan urinib ko\u2019ring.")
      }
      return NextResponse.json({ ok: true })
    }
  }

  const account = await findLinkedUser(msg.from.id)

  // ─── Reply-keyboard button presses ───
  if (msg.text === BTN_FEEDBACK) {
    await sendMessage(
      msg.chat.id,
      "Fikr yoki taklifingizni yozib yuboring. Men uni jamoaga yetkazaman.",
    )
    // Mark a lightweight "awaiting feedback" by stashing nothing — we treat the
    // NEXT plain text as feedback only if it starts with /fikr OR we keep it
    // simple: tell them to use the button then send text. To keep state simple,
    // we accept the next message as feedback via a pending marker.
    if (account) {
      await db
        .insert(telegramPendingCapture)
        .values({
          id: randomUUID(),
          telegramId: BigInt(msg.from.id),
          userId: account.userId,
          kind: 'text',
          title: '__awaiting_feedback__',
          rawText: '__awaiting_feedback__',
        })
        .onConflictDoUpdate({
          target: telegramPendingCapture.telegramId,
          set: { kind: 'text', title: '__awaiting_feedback__', rawText: '__awaiting_feedback__', fileId: null, createdAt: new Date() },
        })
    }
    return NextResponse.json({ ok: true })
  }

  if (msg.text === BTN_ADD) {
    await sendMessage(
      msg.chat.id,
      "Material matnini yozib yuboring yoki fayl (PDF, Word, rasm, audio) tashlang. So\u2019ng tasdiqlaysiz.",
    )
    return NextResponse.json({ ok: true })
  }

  // ─── /fikr command (explicit) ───
  if (msg.text) {
    const fikrMatch = msg.text.trim().match(/^\/fikr(?:\s+([\s\S]+))?$/i)
    if (fikrMatch) {
      const feedback = fikrMatch[1]?.trim()
      if (!feedback) {
        await sendMessage(msg.chat.id, "Fikringizni yozing: <code>/fikr ...</code>")
        return NextResponse.json({ ok: true })
      }
      await sendFeedbackToAdmin(msg.from, feedback, msg.chat.id)
      return NextResponse.json({ ok: true })
    }
  }

  // Non-linked user → onboarding hint with keyboard.
  if (!account) {
    await sendMessage(
      msg.chat.id,
      "Salom! Tizimga kirish uchun saytda <b>Telegram orqali kirish</b> tugmasini bosing.",
      { replyKeyboard: MAIN_KEYBOARD },
    )
    return NextResponse.json({ ok: true })
  }

  // Check for an awaiting-feedback marker (set by the Fikr button).
  const pendingMarker = await db.query.telegramPendingCapture.findFirst({
    where: eq(telegramPendingCapture.telegramId, BigInt(msg.from.id)),
    columns: { rawText: true },
  })
  if (pendingMarker?.rawText === '__awaiting_feedback__' && msg.text) {
    await db
      .delete(telegramPendingCapture)
      .where(eq(telegramPendingCapture.telegramId, BigInt(msg.from.id)))
    await sendFeedbackToAdmin(msg.from, msg.text.trim(), msg.chat.id)
    return NextResponse.json({ ok: true })
  }

  // ─── File messages → stash + confirm ───
  const fileObj =
    msg.document ??
    (msg.audio ? { file_id: msg.audio.file_id, file_name: msg.audio.file_name ?? 'audio.mp3', mime_type: msg.audio.mime_type } : null) ??
    (msg.voice ? { file_id: msg.voice.file_id, file_name: 'voice.ogg', mime_type: 'audio/ogg' } : null)

  if (fileObj) {
    let mime = fileObj.mime_type ?? ''
    if (mime === 'audio/x-m4a') mime = 'audio/mp4'
    if (mime === 'audio/mp3') mime = 'audio/mpeg'
    const sourceType = mimeToSourceType(mime)
    if (!sourceType) {
      await sendMessage(
        msg.chat.id,
        "Bu fayl turi qo\u2019llab-quvvatlanmaydi. PDF, Word, rasm yoki audio yuboring.",
      )
      return NextResponse.json({ ok: true })
    }
    await stashFileCapture(msg.from.id, account.userId, msg.chat.id, {
      fileId: fileObj.file_id,
      fileName: fileObj.file_name ?? `material.${sourceType}`,
      mimeType: mime,
    })
    return NextResponse.json({ ok: true })
  }

  // Photo (sent as image, not file)
  if (msg.photo && msg.photo.length > 0) {
    const largest = msg.photo[msg.photo.length - 1]!
    await stashFileCapture(msg.from.id, account.userId, msg.chat.id, {
      fileId: largest.file_id,
      fileName: 'rasm.jpg',
      mimeType: 'image/jpeg',
    })
    return NextResponse.json({ ok: true })
  }

  // ─── Plain text → stash + confirm (if long enough) ───
  if (msg.text) {
    const text = msg.text.trim()
    if (text.length < 30) {
      await sendMessage(
        msg.chat.id,
        "Material yaratish uchun kamida 30 ta belgili matn yuboring yoki fayl tashlang.",
        { replyKeyboard: MAIN_KEYBOARD },
      )
      return NextResponse.json({ ok: true })
    }
    await stashTextCapture(msg.from.id, account.userId, msg.chat.id, text)
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ ok: true })
}
