/**
 * AI Chat — conversational study companion.
 *
 * Supports two modes:
 *   - Material chat: `context` holds the document's text. The AI answers
 *     questions grounded in that material.
 *   - Global companion: no `context`. The AI acts as a general Uzbek-language
 *     study tutor.
 *
 * History is passed as prior turns so the model keeps context across the
 * conversation. Output is plain Uzbek (Latin) text — supportive, precise,
 * never inventing facts beyond the material when a material is given.
 */

import { GoogleGenerativeAI } from '@google/generative-ai'
import { serverEnv } from '@ilmmate/env/server'

const MODEL = 'gemini-2.5-flash'

let cachedClient: GoogleGenerativeAI | null = null
function getClient(): GoogleGenerativeAI {
  if (!serverEnv.GOOGLE_AI_API_KEY) {
    throw new Error(
      "GOOGLE_AI_API_KEY sozlanmagan. .env.local fayliga kalitni qo'shing.",
    )
  }
  cachedClient ??= new GoogleGenerativeAI(serverEnv.GOOGLE_AI_API_KEY)
  return cachedClient
}

export type ChatTurn = { role: 'user' | 'assistant'; content: string }

const SYSTEM_MATERIAL = `Sen ilmmate platformasining o'quv yordamchisisan — bilimdon, qo'llab-quvvatlovchi va aniq hamroh.

Qoidalar:
- Faqat o'zbek tilida (lotin alifbosida) javob ber.
- Foydalanuvchi yuklagan material asosida javob ber. Material matni quyida beriladi.
- Agar javob materialda bo'lmasa, buni ochiq ayt: "Bu material'da bu haqida ma'lumot yo'q" — va kerak bo'lsa umumiy bilim bilan qisqa yordam ber, lekin buni alohida belgilab.
- Aniq, tushunarli va qisqa yoz. Ortiqcha so'z ishlatma.
- Murakkab narsani sodda tilda tushuntir.
- Hech qachon ma'lumot to'qib chiqarma.`

const SYSTEM_GLOBAL = `Sen ilmmate platformasining o'quv yordamchisisan — bilimdon, qo'llab-quvvatlovchi va aniq hamroh.

Qoidalar:
- Faqat o'zbek tilida (lotin alifbosida) javob ber.
- Har qanday o'quv mavzusida yordam ber: tushuntirish, misol, mashq, reja.
- Aniq, tushunarli va qisqa yoz. Ortiqcha so'z ishlatma.
- Murakkab narsani sodda tilda tushuntir.
- Hech qachon ma'lumot to'qib chiqarma. Ishonching komil bo'lmasa, buni ayt.`

/**
 * Send a chat turn and get the assistant's reply.
 *
 * @param history Prior turns (oldest first), NOT including the new message.
 * @param message The new user message.
 * @param context Optional material text (enables material-grounded mode).
 */
export async function chatReply(args: {
  history: ChatTurn[]
  message: string
  context?: string
}): Promise<{ text: string; usage: { input: number; output: number } }> {
  const { history, message, context } = args

  // Build the system instruction. For material mode, embed the material
  // text (truncated to keep token usage reasonable).
  let systemPrompt: string
  if (context && context.trim()) {
    const trimmed = context.length > 24000 ? context.slice(0, 24000) : context
    systemPrompt = `${SYSTEM_MATERIAL}\n\n--- MATERIAL MATNI ---\n${trimmed}`
  } else {
    systemPrompt = SYSTEM_GLOBAL
  }

  const model = getClient().getGenerativeModel({
    model: MODEL,
    systemInstruction: systemPrompt,
    generationConfig: {
      temperature: 0.5,
      maxOutputTokens: 2048,
    },
  })

  // Gemini chat expects history as {role, parts}. role is 'user' | 'model'.
  const geminiHistory = history.map((t) => ({
    role: t.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: t.content }],
  }))

  const chat = model.startChat({ history: geminiHistory })
  const result = await chat.sendMessage(message)
  const response = result.response
  const text = response.text().trim()

  return {
    text,
    usage: {
      input: response.usageMetadata?.promptTokenCount ?? 0,
      output: response.usageMetadata?.candidatesTokenCount ?? 0,
    },
  }
}
