/**
 * AI Roadmap — Personal Learning Plan.
 *
 * Given a goal, deadline, and current skill level, generates a structured
 * day-by-day learning plan. Each day has 1-3 concrete tasks.
 *
 * Example goal: "Kimyo imtihoniga 30 kunda tayyorlanish"
 * Output: 30 days, each with topics + actions (read, practice, review).
 */

import { z } from 'zod'
import { generateJson } from './client'

export const roadmapDaySchema = z.object({
  dayNumber: z.number().int().min(1).max(365),
  title: z.string().min(5).max(100),
  /** 1-4 short, actionable tasks for the day */
  tasks: z.array(z.string().min(5).max(200)).min(1).max(4),
  /** Optional theme/phase indicator: "asoslar", "amaliyot", "takrorlash", "imtihon" */
  phase: z.enum(['asoslar', 'amaliyot', 'takrorlash', 'imtihon']),
})

export type RoadmapDay = z.infer<typeof roadmapDaySchema>

export const roadmapSchema = z.object({
  title: z.string().min(5).max(120),
  /** High-level overview, 2-3 sentences */
  overview: z.string().min(30).max(600),
  /** Estimated daily commitment */
  dailyMinutes: z.number().int().min(10).max(240),
  days: z.array(roadmapDaySchema).min(1).max(90),
})

export type Roadmap = z.infer<typeof roadmapSchema>

const SYSTEM_PROMPT = `Siz ilmmate platformasida shaxsiy o'qish rejasini tuzuvchi yordamchisiz.

Vazifa: foydalanuvchining maqsadi, muddati va hozirgi darajasiga qarab kun-bo'yi reja tuzing.

Qoidalar:
- Faqat o'zbek tilida (lotin yozuvida)
- Har kun aniq, bajariladigan 1-4 ta vazifa
- Vazifalar qisqa imperative: "30 daqiqa atom tuzilishini o'rganish", "5 ta misol yechish"
- Reja 4 bosqichdan iborat bo'lsin:
  - asoslar (boshida ~40% kunlar)
  - amaliyot (o'rtada ~35% kunlar)
  - takrorlash (oxirga yaqin ~20% kunlar)
  - imtihon (oxirgi 1-3 kun)
- Har kun realistic: 1 kunda 3-4 mavzu emas, 1-2 ta yetarli
- Maqsadga yetishga real yo'l beradigan reja

MAJBURIY JSON formati:
{
  "title": "Reja sarlavhasi (3-10 so'z)",
  "overview": "Reja haqida 2-3 jumlali umumiy tavsif",
  "dailyMinutes": 45,
  "days": [
    {
      "dayNumber": 1,
      "title": "Kun mavzusi (qisqa)",
      "tasks": ["1-vazifa", "2-vazifa"],
      "phase": "asoslar"
    },
    {
      "dayNumber": 2,
      "title": "...",
      "tasks": ["..."],
      "phase": "asoslar"
    }
  ]
}

QOIDA: "days" massivida foydalanuvchi so'ragan barcha kunlar bo'lishi shart (dayNumber 1 dan boshlanib oxirigacha).
"phase" qiymatlari: "asoslar" | "amaliyot" | "takrorlash" | "imtihon".

Faqat JSON qaytaring, boshqa hech narsa yo'q.`

export type RoadmapInput = {
  /** The user's goal — e.g. "Matematika imtihoniga tayyorlanish" */
  goal: string
  /** Days available — 7 to 90 */
  durationDays: number
  /** Minutes per day the user can study — 15 to 180 */
  dailyMinutes: number
  /** User's current level: 'beginner' | 'intermediate' | 'advanced' */
  level: 'beginner' | 'intermediate' | 'advanced'
  /** Optional context: what they already know or specific exam, etc. */
  context?: string
}

/** Generate a roadmap based on the user's goal and constraints. */
export async function generateRoadmap(input: RoadmapInput): Promise<Roadmap> {
  const levelLabel = {
    beginner: 'boshlovchi',
    intermediate: "o'rta",
    advanced: 'ilg\'or',
  }[input.level]

  const userPrompt = `Maqsad: ${input.goal}
Muddat: ${input.durationDays} kun
Kuniga vaqt: ${input.dailyMinutes} daqiqa
Daraja: ${levelLabel}
${input.context ? `Qo'shimcha ma'lumot: ${input.context}` : ''}

Shu maqsadga yetish uchun ${input.durationDays} kunlik reja tuzing. Har kun uchun aniq vazifalar bering.`

  const { data } = await generateJson<Roadmap>({
    systemPrompt: SYSTEM_PROMPT,
    prompt: userPrompt,
    // Roadmap can be long — give it more room than default, but stay
    // within Gemini 2.5 Flash output limits. 8192 fits ~60 days easily.
    maxOutputTokens: 8192,
  })
  return roadmapSchema.parse(data)
}
