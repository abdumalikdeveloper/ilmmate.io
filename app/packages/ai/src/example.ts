/**
 * Real-life example generator.
 *
 * Given an abstract concept or rule, produces 1-2 concrete examples
 * from everyday Uzbek life: home, market, school, transport, etc.
 *
 * The goal is to anchor abstract material in tangible experience.
 */

import { z } from 'zod'
import { generateJson } from './client'

export const exampleSchema = z.object({
  examples: z
    .array(
      z.object({
        scene: z.string().min(5).max(80), // e.g. "Bozorda savdo"
        story: z.string().min(30).max(500),
      }),
    )
    .min(1)
    .max(3),
})

export type RealLifeExamples = z.infer<typeof exampleSchema>

const SYSTEM_PROMPT = `Siz ilmmate platformasida abstrakt tushunchalarni hayotdan misol bilan tushuntiruvchisiz.

Vazifa: berilgan tushuncha yoki qoidaga 1-2 ta hayotdan misol keltiring.

Qoidalar:
- Faqat o'zbek tilida (lotin yozuvida)
- Misollar O'zbekiston kontekstida bo'lsin: bozor, oshxona, choyxona, ko'cha, maktab, transport, oila
- Har misol kichik hikoya — 2-4 jumla, vizual va aniq
- "Tasavvur qiling..." bilan boshlash mumkin
- Texnik atamalar emas, kundalik so'zlar
- Misol haqiqatdan mavzu bilan bog'liq bo'lsin — sun'iy emas

Format: faqat JSON qaytaring, boshqa hech narsa yo'q:
{
  "examples": [
    {
      "scene": "Sahna nomi (3-5 so'z, masalan 'Choyxonada hisob')",
      "story": "Hikoya (2-4 jumla)"
    }
  ]
}

1 ta misol kichik tushuncha uchun yetadi. Murakkab tushunchaga 2-3 ta bering.`

/**
 * Generate real-life examples for a concept.
 *
 * @param concept - The abstract idea, rule, or definition
 * @param context - Optional broader context (subject area)
 * @param count - How many examples to generate (1-3)
 */
export async function generateRealLifeExamples(
  concept: string,
  context?: string,
  count: number = 2,
): Promise<RealLifeExamples> {
  const userPrompt = `${
    context ? `Mavzu sohasi: ${context}\n\n` : ''
  }Quyidagi tushunchaga ${count} ta hayotiy misol keltiring:\n\n${concept}`

  const { data } = await generateJson<{
    examples: Array<{ scene: string; story: string }>
  }>({
    systemPrompt: SYSTEM_PROMPT,
    prompt: userPrompt,
  })
  return exampleSchema.parse(data)
}
