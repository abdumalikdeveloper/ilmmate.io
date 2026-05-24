/**
 * Image OCR — extract text from a photo using Gemini Vision.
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

export async function extractTextFromImage(
  imageBuffer: Buffer,
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp',
): Promise<{ text: string; pageCount: number; wordCount: number }> {
  const model = getClient().getGenerativeModel({
    model: MODEL,
    generationConfig: {
      temperature: 0.1, // factual extraction, not creative
      maxOutputTokens: 4096,
    },
  })

  const base64 = imageBuffer.toString('base64')

  // Gemini SDK accepts an array of parts directly
  const result = await model.generateContent([
    {
      inlineData: {
        mimeType,
        data: base64,
      },
    },
    `Bu rasmdan barcha matnni o'qib chiqing. Qoidalar:

- Faqat matnni qaytaring, hech qanday izoh yoki tushuntirish bermang
- Qo'lyozma matni bo'lsa, iloji boricha to'g'ri ko'chiring
- Bosma matn — to'g'ri tartibda
- Matematik formulalar bo'lsa, LaTeX-style yozing (masalan: x^2 + 2x = 0)
- Jadval bo'lsa, qatorma-qator yozing
- Tasvir/diagram tavsifi yo'q — faqat matn
- O'zbek tilidagi matnni lotin alifbosida saqlang

Faqat matn, boshqa hech narsa.`,
  ])

  const text = result.response.text().trim()
  if (!text) throw new Error("Rasmdan matn ajratib bo'lmadi")

  return {
    text,
    pageCount: 1,
    wordCount: text.split(/\s+/).filter(Boolean).length,
  }
}
