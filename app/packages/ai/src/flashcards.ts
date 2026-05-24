/**
 * Flashcard generation.
 *
 * Given a chunk of source material, produce 10-20 high-quality flashcards
 * in Uzbek. Each card has:
 *  - front: a question or prompt
 *  - back: the answer or explanation
 *  - difficulty: 'easy' | 'medium' | 'hard'
 *
 * Design choices:
 *  - Output in Uzbek (Latin script) — matches platform language
 *  - Difficulty distribution: ~30% easy, ~50% medium, ~20% hard
 *  - Cards test understanding, not just memorization
 *  - System prompt enforces voice + format constraints
 */

import { z } from 'zod'
import { generateJson } from './client'

// ─── Output schema ───

export const flashcardSchema = z.object({
  front: z.string().min(3).max(500),
  back: z.string().min(3).max(1000),
  difficulty: z.enum(['easy', 'medium', 'hard']),
})

export const flashcardSetSchema = z.object({
  cards: z.array(flashcardSchema).min(5).max(25),
})

export type Flashcard = z.infer<typeof flashcardSchema>
export type FlashcardSet = z.infer<typeof flashcardSetSchema>

// ─── System prompt ───

const SYSTEM_PROMPT = `Siz ilmmate platformasidagi o'rganish yordamchisisiz. Sizning vazifangiz — berilgan o'quv materialidan sifatli flashkartalar yaratish.

Qoidalar:
1. Hammasi O'zbek tilida (Lotin yozuvi) bo'lsin.
2. Har bir flashkarta yagona aniq tushunchani tekshirsin.
3. Savollar tushunishni tekshirsin, faqat eslab qolishni emas.
4. Qiyinlik darajalari:
   - "easy" (~30%): aniq, asosiy faktlar
   - "medium" (~50%): ikki tushuncha o'rtasidagi bog'liqliklar
   - "hard" (~20%): qo'llash, tahlil, tanqidiy fikrlash
5. Qisqa va aniq. Front 1-2 jumla, back 1-3 jumla.
6. Material'da yo'q narsalarni o'zingizdan to'qib chiqarmang.
7. Faqat ilmiy, akademik, intellektual o'rganish material bilan ishlang. Boshqa mavzu kirgan bo'lsa, eng yaxshi 5 ta umumiy karta yarating.

Format: JSON object with key "cards" — array of objects with keys: front, back, difficulty.`

// ─── Generation function ───

export async function generateFlashcards(args: {
  /** Source text — usually a chunk of the document. */
  sourceText: string
  /** Document title for context. */
  documentTitle: string
  /** Target count of cards. Default 12. */
  count?: number
}): Promise<{ cards: Flashcard[]; usage: { input: number; output: number } }> {
  const targetCount = args.count ?? 12

  // Truncate source if too long — Gemini 2.0 Flash has 1M token context,
  // but we don't need that much, and shorter prompts are cheaper.
  const maxSourceChars = 30_000 // ~7500 tokens
  const truncatedSource =
    args.sourceText.length > maxSourceChars
      ? args.sourceText.slice(0, maxSourceChars) + '\n\n[...matn qisqartirildi]'
      : args.sourceText

  const userPrompt = `Material sarlavhasi: "${args.documentTitle}"

Material matni:
"""
${truncatedSource}
"""

Yuqoridagi materialdan ${targetCount} ta flashkarta yarating. JSON formatida qaytaring.`

  const result = await generateJson<unknown>({
    prompt: userPrompt,
    systemPrompt: SYSTEM_PROMPT,
    temperature: 0.4,
    maxOutputTokens: 8192,
  })

  // Validate the response shape with Zod
  const parsed = flashcardSetSchema.safeParse(result.data)
  if (!parsed.success) {
    throw new Error(
      `Flashcards JSON validation failed: ${parsed.error.issues
        .map((i) => i.message)
        .join('; ')}`,
    )
  }

  return {
    cards: parsed.data.cards,
    usage: result.usage,
  }
}
