/**
 * Summary generation.
 *
 * Produces a structured summary of source material:
 *  - title: short title (3-8 words)
 *  - keyPoints: 3-7 bullet-style main ideas (1-2 sentences each)
 *  - tldr: one-sentence takeaway
 *
 * Output in Uzbek. Format: Markdown-ish plain text, no fancy formatting.
 */

import { z } from 'zod'
import { generateJson } from './client'

export const summarySchema = z.object({
  title: z.string().min(3).max(120),
  keyPoints: z.array(z.string().min(10).max(400)).min(3).max(7),
  tldr: z.string().min(10).max(280),
})

export type Summary = z.infer<typeof summarySchema>

const SYSTEM_PROMPT = `Siz ilmmate platformasidagi o'rganish yordamchisisiz. Berilgan o'quv materialidan aniq, foydali xulosa yarating.

Qoidalar:
1. Hammasi O'zbek tilida (Lotin yozuvi).
2. Tushunarli, sodda til.
3. "title": 3-8 so'zdan iborat sarlavha
4. "keyPoints": 3-7 ta asosiy g'oya. Har biri 1-2 jumla. Material'dagi eng muhim narsalar.
5. "tldr": bitta jumla — eng asosiy xulosa. 280 belgidan oshmasin.
6. Hammasini material'dan oling — o'zingizdan qo'shmang.
7. Slogan, motivatsion gaplardan saqlaning.

Format: JSON object with keys: title, keyPoints (array of strings), tldr.`

export async function generateSummary(args: {
  sourceText: string
  documentTitle: string
}): Promise<{ summary: Summary; usage: { input: number; output: number } }> {
  const maxSourceChars = 30_000
  const truncatedSource =
    args.sourceText.length > maxSourceChars
      ? args.sourceText.slice(0, maxSourceChars) + '\n\n[...matn qisqartirildi]'
      : args.sourceText

  const userPrompt = `Material sarlavhasi: "${args.documentTitle}"

Material matni:
"""
${truncatedSource}
"""

Yuqoridagi material uchun xulosa yarating. JSON formatida qaytaring.`

  const result = await generateJson<unknown>({
    prompt: userPrompt,
    systemPrompt: SYSTEM_PROMPT,
    temperature: 0.3,
    maxOutputTokens: 2048,
  })

  const parsed = summarySchema.safeParse(result.data)
  if (!parsed.success) {
    throw new Error(
      `Summary JSON validation failed: ${parsed.error.issues
        .map((i) => i.message)
        .join('; ')}`,
    )
  }

  return {
    summary: parsed.data,
    usage: result.usage,
  }
}
