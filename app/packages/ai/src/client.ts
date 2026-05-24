/**
 * Gemini client.
 *
 * Uses Google's @google/generative-ai SDK with the 2.0 Flash model.
 * 2.0 Flash:
 *  - Input: ~$0.10 per 1M tokens
 *  - Output: ~$0.40 per 1M tokens
 *  - 1M token context window
 *  - Strong multilingual support (Uzbek included)
 *
 * Free tier: 15 requests/min, 1500 requests/day. Sufficient for dev and
 * early launch. Production needs paid tier.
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

/** Generate text from a prompt. Single-shot, no streaming for now. */
export async function generateText(args: {
  prompt: string
  systemPrompt?: string
  /** Higher = more creative, lower = more deterministic. Default 0.4. */
  temperature?: number
  /** Max output tokens. Default 2048. */
  maxOutputTokens?: number
}): Promise<{ text: string; usage: { input: number; output: number } }> {
  const client = getClient()
  const model = client.getGenerativeModel({
    model: MODEL,
    systemInstruction: args.systemPrompt,
    generationConfig: {
      temperature: args.temperature ?? 0.4,
      maxOutputTokens: args.maxOutputTokens ?? 2048,
    },
  })

  const result = await model.generateContent(args.prompt)
  const response = result.response
  const text = response.text()

  return {
    text,
    usage: {
      input: response.usageMetadata?.promptTokenCount ?? 0,
      output: response.usageMetadata?.candidatesTokenCount ?? 0,
    },
  }
}

/**
 * Generate JSON directly. Gemini supports `responseMimeType: 'application/json'`
 * with a schema, so we get back valid JSON without manual parsing.
 *
 * Returns parsed JSON. Throws if parsing fails (shouldn't happen with the
 * MIME-type constraint, but defensive).
 */
export async function generateJson<T = unknown>(args: {
  prompt: string
  systemPrompt?: string
  /** Lower for structured output. Default 0.3. */
  temperature?: number
  maxOutputTokens?: number
}): Promise<{ data: T; usage: { input: number; output: number } }> {
  const client = getClient()
  const model = client.getGenerativeModel({
    model: MODEL,
    systemInstruction: args.systemPrompt,
    generationConfig: {
      temperature: args.temperature ?? 0.3,
      maxOutputTokens: args.maxOutputTokens ?? 8192,
      responseMimeType: 'application/json',
    },
  })

  const result = await model.generateContent(args.prompt)
  const response = result.response
  const rawText = response.text()

  // Check if Gemini hit the output token limit (truncated JSON)
  const finishReason = response.candidates?.[0]?.finishReason
  if (finishReason === 'MAX_TOKENS') {
    throw new Error(
      `Gemini javobi juda uzun bo'ldi. Material qisqaroq bo'lsa qayta urinib ko'ring.`,
    )
  }

  let data: T
  try {
    data = JSON.parse(rawText) as T
  } catch (err) {
    // Truncated or malformed JSON — show enough context to debug
    throw new Error(
      `Gemini yaroqsiz JSON qaytardi (finishReason=${finishReason}): ${rawText.slice(0, 300)}`,
    )
  }

  return {
    data,
    usage: {
      input: response.usageMetadata?.promptTokenCount ?? 0,
      output: response.usageMetadata?.candidatesTokenCount ?? 0,
    },
  }
}
