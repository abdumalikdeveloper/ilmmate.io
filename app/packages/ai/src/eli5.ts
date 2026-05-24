/**
 * ELI5 — Explain Like I'm 5.
 *
 * Takes a concept or piece of text and rewrites it in extremely simple,
 * everyday language with concrete analogies. Aimed at making
 * abstract or technical material accessible.
 */

import { z } from 'zod'
import { generateJson } from './client'

export const eli5Schema = z.object({
  explanation: z.string().min(30).max(2000),
  /** Optional concrete analogy ("Bu xuddi...") */
  analogy: z.string().min(10).max(500),
})

export type Eli5 = z.infer<typeof eli5Schema>

const SYSTEM_PROMPT = `Siz ilmmate platformasida murakkab tushunchalarni soddalashtiruvchi yordamchisiz.

Vazifa: berilgan tushuncha yoki matnni 10 yoshli bolaga tushuntirib bera oladigan tilda qayta yozing.

Qoidalar:
- Faqat o'zbek tilida (lotin yozuvida) yozing
- Murakkab atamalardan qoching. Agar kerak bo'lsa — har birini izohlang
- Qisqa jumlalar ishlating
- Real hayotdan, oddiy ashyolardan misol keltiring
- "Bu xuddi..." bilan boshlanadigan analogiya bering (oshxona, sport, hayvonlar, o'yinlar)
- Hech qachon "kompleksitet", "abstraktsiya" kabi murakkab so'zlarni ishlatmang
- Snobistik bo'lmang — do'stona, samimiy

Format: faqat JSON qaytaring, boshqa hech narsa yo'q:
{
  "explanation": "Sodda tushuntirish (2-4 jumla, do'stona ohangda)",
  "analogy": "Bu xuddi... (1 jumla, oddiy, oshxonadan/sportdan misol)"
}`

/**
 * Generate an ELI5 explanation for a given concept or text.
 *
 * @param input - The concept, definition, or text to simplify
 * @param context - Optional broader context (e.g. the parent document's title)
 */
export async function generateEli5(
  input: string,
  context?: string,
): Promise<Eli5> {
  const userPrompt = context
    ? `Mavzu/material: ${context}\n\nQuyidagi tushunchani soddalashtiring:\n\n${input}`
    : `Quyidagi tushunchani soddalashtiring:\n\n${input}`

  const { data } = await generateJson<{ explanation: string; analogy: string }>({
    systemPrompt: SYSTEM_PROMPT,
    prompt: userPrompt,
  })
  return eli5Schema.parse(data)
}
