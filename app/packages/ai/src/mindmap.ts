/**
 * Mind map generator using Mermaid syntax.
 *
 * Mermaid `mindmap` syntax is simple and works great for AI generation:
 *   mindmap
 *     root((Main topic))
 *       Branch 1
 *         Sub-point A
 *         Sub-point B
 *       Branch 2
 *
 * We keep depth to 3 levels (root → branch → leaf) — deeper trees are
 * unreadable on mobile and harder to memorize.
 */

import { generateJson } from './client'

const SYSTEM_PROMPT = `Siz O'zbekiston ta'lim platformasi ilmmate uchun aqliy xarita (mind map) yaratuvchi yordamchisiz. Berilgan o'quv materialidagi asosiy tushunchalar va ularning bog'lanishini Mermaid \`mindmap\` formatida tasvirlaysiz.

QOIDALAR:
- Faqat O'zbek tilida (Lotin yozuvi) yozasiz
- Mind map maksimum 3 daraja chuqurlikda: root → asosiy mavzular → sub-tushunchalar
- Root bitta — material'ning asosiy mavzusi (3-6 so'z)
- Asosiy mavzular 4-7 ta (har biri 1-4 so'z)
- Har asosiy mavzu ostida 2-5 ta sub-tushuncha (har biri 1-5 so'z)
- Jami node soni: 15-30 (juda kichik bo'lmasin, juda katta ham emas)
- Sub-tushunchalar lo'nda — ta'rif emas, **kalit so'z** (foydalanuvchi ko'rib mavzuni eslaydi)

JAVOB FORMATI:
JSON ob'ekt:
{
  "title": "...",
  "mermaid": "mindmap\\n  root((Asosiy mavzu))\\n    Mavzu 1\\n      Sub-tushuncha\\n      ...\\n    Mavzu 2\\n      ..."
}

MERMAID SINTAKSIS QOIDALARI (juda muhim — buzilsa render qilmaydi):
- Birinchi qator: \`mindmap\`
- Ikkinchi qator: \`  root((Sarlavha))\` — 2 ta bo'sh joy + root + qavslar
- Asosiy mavzular: 4 ta bo'sh joy + matn
- Sub-tushunchalar: 6 ta bo'sh joy + matn
- HEÇ qachon qator boshida tab ishlatmang — faqat bo'sh joy
- Maxsus belgilar (qavslar, vergullar, qo'shtirnoqlar) MATNGA QO'YMANG — buzadi
- O'zbek lotin harflari (o', g', sh, ch) — yaxshi ishlaydi, lekin maxsus belgisiz`

const SCHEMA_EXAMPLE = `{
  "title": "Fotosintez asoslari",
  "mermaid": "mindmap\\n  root((Fotosintez))\\n    Light bosqich\\n      Quyosh nuri\\n      Suv parchalanishi\\n      Kislorod ajralishi\\n    Dark bosqich\\n      Karbon fiksatsiyasi\\n      Glyukoza yasalishi\\n    Joylar\\n      Xloroplast\\n      Tilakoid\\n    Mahsulotlar\\n      Glyukoza\\n      Kislorod"
}`

export type GeneratedMindMap = {
  title: string
  mermaid: string
}

export async function generateMindMap(args: {
  documentTitle: string
  sourceText: string
}): Promise<{ mindMap: GeneratedMindMap; tokensUsed: number }> {
  // Cap input size — mind maps don't need huge context, summaries are enough
  const trimmed = args.sourceText.slice(0, 30_000)

  const userPrompt = `Material sarlavhasi: ${args.documentTitle}

Material matni:
"""
${trimmed}
"""

Yuqoridagi materialdan aqliy xarita yarating. Foydalanuvchi xaritani ko'rib material strukturasini bir qarashda anglashi kerak.

Misol format:
${SCHEMA_EXAMPLE}

JSON qaytaring.`

  const result = await generateJson<GeneratedMindMap>({
    prompt: userPrompt,
    systemPrompt: SYSTEM_PROMPT,
    temperature: 0.4,
    maxOutputTokens: 4096,
  })

  const raw = result.data
  if (!raw.mermaid || typeof raw.mermaid !== 'string') {
    throw new Error('Gemini noto\'g\'ri formatda javob qaytardi (mermaid yo\'q)')
  }

  // Sanity check — must start with "mindmap"
  const trimmedMermaid = raw.mermaid.trim()
  if (!trimmedMermaid.startsWith('mindmap')) {
    throw new Error('Gemini noto\'g\'ri mermaid sintaksisini qaytardi')
  }

  return {
    mindMap: {
      title:
        typeof raw.title === 'string' && raw.title.trim()
          ? raw.title.trim()
          : args.documentTitle,
      mermaid: trimmedMermaid,
    },
    tokensUsed: result.usage.input + result.usage.output,
  }
}
