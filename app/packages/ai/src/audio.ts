/**
 * Audio transcription — convert a lecture/podcast recording to text using
 * Gemini's multimodal audio support.
 *
 * Gemini 2.5 Flash accepts audio inline (base64) and can transcribe it.
 * We keep the prompt strictly extractive: return the spoken text, no
 * commentary. Output is used as the material's rawText, same as PDF/image.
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

export type AudioMime =
  | 'audio/mpeg'
  | 'audio/mp3'
  | 'audio/wav'
  | 'audio/ogg'
  | 'audio/m4a'
  | 'audio/mp4'
  | 'audio/aac'
  | 'audio/webm'

/**
 * Transcribe an audio recording to text.
 *
 * @param audioBuffer Raw audio bytes.
 * @param mimeType Audio MIME type.
 */
export async function transcribeAudio(
  audioBuffer: Buffer,
  mimeType: AudioMime,
): Promise<{ text: string; pageCount: number; wordCount: number }> {
  const model = getClient().getGenerativeModel({
    model: MODEL,
    generationConfig: {
      temperature: 0.1, // faithful transcription, not creative
      maxOutputTokens: 8192,
    },
  })

  const base64 = audioBuffer.toString('base64')

  const result = await model.generateContent([
    {
      inlineData: {
        mimeType,
        data: base64,
      },
    },
    `Bu audio yozuvni to'liq matnga aylantiring (transkripsiya). Qoidalar:

- Faqat aytilgan so'zlarni yozing, hech qanday izoh, sarlavha yoki tushuntirish qo'shmang
- Tabiiy gaplar va paragraflarga ajrating
- O'zbek tilidagi nutqni lotin alifbosida yozing
- Aniq eshitilmagan joylarni [...] bilan belgilang
- Matematik atamalar bo'lsa, to'g'ri yozing

Faqat transkript matni, boshqa hech narsa.`,
  ])

  const text = result.response.text().trim()
  if (!text) throw new Error("Audio'dan matn ajratib bo'lmadi")

  return {
    text,
    pageCount: 1,
    wordCount: text.split(/\s+/).filter(Boolean).length,
  }
}
