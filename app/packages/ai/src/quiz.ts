/**
 * Quiz generator — multiple-choice questions from source material.
 *
 * Returns 10 questions. Each has:
 *   - prompt: the question text
 *   - options: 4 strings
 *   - correctIndex: 0-3
 *   - explanation: 1-2 sentence rationale
 *
 * We stick to multiple-choice only for v1. Open-ended grading would require
 * a second AI call per submission — too slow and expensive. We'll add it
 * later if users ask.
 */

import { generateJson } from './client'

const SYSTEM_PROMPT = `Siz O'zbekiston ta'lim platformasi ilmmate uchun test savollarini yaratuvchi yordamchisiz. Berilgan o'quv materialidan to'g'ri tanlovli (multiple-choice) savollar tuzasiz.

QOIDALAR:
- Faqat O'zbek tilida (Lotin yozuvi) yozasiz
- 10 ta savol tuzasiz
- Har savol — material mazmuniga asoslangan, lekin so'zma-so'z ko'chirma emas
- Har savol uchun aniq 4 ta variant — ulardan faqat bittasi to'g'ri
- Noto'g'ri variantlar ham ishonarli bo'lishi kerak — material mavzusiga aloqador, lekin xato
- Variantlar bir-biriga o'xshamasligi kerak (uzunligi, formati taxminan teng)
- Har savolga 1-2 jumla tushuntirish: nima uchun to'g'ri javob to'g'ri
- Savollar qiyinligi turlicha bo'lsin: 4 ta oson, 4 ta o'rta, 2 ta qiyin
- Tartib: oson → o'rta → qiyin (oxiriga qarab qiyinlashadi)

JAVOB FORMATI:
JSON ob'ekt:
{
  "title": "...",
  "questions": [
    {
      "prompt": "...",
      "options": ["A", "B", "C", "D"],
      "correctIndex": 0,
      "explanation": "...",
      "difficulty": "easy" | "medium" | "hard"
    }
  ]
}

QO'SHIMCHA QOIDALAR:
- Title — material mavzusini ifodalovchi qisqa nom (3-7 so'z)
- prompt 1 jumla, savol belgisi bilan
- options qisqa va aniq (har biri 1-15 so'z)
- "Yuqoridagilarning barchasi", "Hech qaysi" kabi shubhali variantlardan saqlaning
- correctIndex 0 dan 3 gacha bo'lgan butun son
- explanation lo'nda va ma'lumotli — foydalanuvchi noto'g'ri javob bersa, shu o'rganadi`

const SCHEMA_EXAMPLE = `{
  "title": "Fotosintez asoslari",
  "questions": [
    {
      "prompt": "Fotosintez jarayonida quyosh nuri qaysi pigment tomonidan yutadiladi?",
      "options": ["Karotin", "Xlorofill", "Antosiyan", "Lutein"],
      "correctIndex": 1,
      "explanation": "Xlorofill o'simlik hujayralarining xloroplastlarida joylashgan asosiy fotosintez pigmenti.",
      "difficulty": "easy"
    }
  ]
}`

type RawQuestion = {
  prompt: string
  options: string[]
  correctIndex: number
  explanation: string
  difficulty?: 'easy' | 'medium' | 'hard'
}

type RawQuizPayload = {
  title: string
  questions: RawQuestion[]
}

export type GeneratedQuiz = {
  title: string
  questions: Array<{
    prompt: string
    options: string[]
    correctIndex: number
    explanation: string
    difficulty: 'easy' | 'medium' | 'hard'
  }>
}

export async function generateQuiz(args: {
  documentTitle: string
  sourceText: string
}): Promise<{ quiz: GeneratedQuiz; tokensUsed: number }> {
  // Hard cap on input size — Gemini handles much more, but huge inputs slow us
  // down and the marginal quality improvement is small
  const trimmed = args.sourceText.slice(0, 40_000)

  const userPrompt = `Material sarlavhasi: ${args.documentTitle}

Material matni:
"""
${trimmed}
"""

Yuqoridagi materialdan 10 ta multiple-choice savol tuzing.

Misol format:
${SCHEMA_EXAMPLE}

JSON qaytaring.`

  const result = await generateJson<RawQuizPayload>({
    prompt: userPrompt,
    systemPrompt: SYSTEM_PROMPT,
    temperature: 0.5,
    maxOutputTokens: 8192,
  })

  // Validate + sanitize
  const raw = result.data
  if (!raw.questions || !Array.isArray(raw.questions)) {
    throw new Error('Gemini noto\'g\'ri formatda javob qaytardi (questions massivi yo\'q)')
  }

  const validQuestions = raw.questions
    .filter((q): q is RawQuestion => {
      return (
        typeof q.prompt === 'string' &&
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        q.options.every((o) => typeof o === 'string') &&
        typeof q.correctIndex === 'number' &&
        q.correctIndex >= 0 &&
        q.correctIndex <= 3 &&
        typeof q.explanation === 'string'
      )
    })
    .map((q) => ({
      prompt: q.prompt.trim(),
      options: q.options.map((o) => o.trim()),
      correctIndex: q.correctIndex,
      explanation: q.explanation.trim(),
      difficulty: (q.difficulty ?? 'medium') as 'easy' | 'medium' | 'hard',
    }))

  if (validQuestions.length < 3) {
    throw new Error(
      `Gemini yetarli savol yarata olmadi (${validQuestions.length}/10). Material qisqa yoki noaniq bo'lishi mumkin.`,
    )
  }

  return {
    quiz: {
      title: typeof raw.title === 'string' ? raw.title.trim() : args.documentTitle,
      questions: validQuestions,
    },
    tokensUsed: result.usage.input + result.usage.output,
  }
}
