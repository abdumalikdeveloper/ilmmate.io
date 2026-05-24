/**
 * Nur darajalari — 9 ta daraja.
 *
 * Foydalanuvchining `nurBalance` qiymatiga qarab daraja aniqlanadi.
 * Daraja `Uchqun` (0 Nur) dan `Quyosh` (300k+ Nur) gacha.
 *
 * Brand metaforasi: olovdan quyoshga — har daraja yorug'lik turi.
 */

export type NurLevelKey =
  | 'uchqun'
  | "shu'la"
  | 'yog\'du'
  | 'olov'
  | "mash'al"
  | 'ziyo'
  | 'yulduz'
  | 'oy'
  | 'quyosh'

export type NurLevel = {
  key: NurLevelKey
  index: number // 1-9
  name: string
  threshold: number
  /** Short tagline shown when user reaches this level. */
  tagline: string
  /** Hex color for the avatar ring + accent. */
  color: string
  /** Whether the level has a glow effect (top tiers). */
  glow: boolean
}

export const NUR_LEVELS: NurLevel[] = [
  {
    key: 'uchqun',
    index: 1,
    name: 'Uchqun',
    threshold: 0,
    tagline: 'Bilim olishga bo\'lgan ilk intilish',
    color: '#E5E0CC', // cream/border — almost invisible
    glow: false,
  },
  {
    key: "shu'la",
    index: 2,
    name: "Shu'la",
    threshold: 200,
    tagline: 'Qorong\'ulikdan yo\'l topa boshlash',
    color: '#FFF5C2', // yellow-soft
    glow: false,
  },
  {
    key: 'yog\'du',
    index: 3,
    name: 'Yog\'du',
    threshold: 1_000,
    tagline: 'Barqarorlik bosqichi — tizimli o\'qish',
    color: '#FFEF91', // yellow
    glow: false,
  },
  {
    key: 'olov',
    index: 4,
    name: 'Olov',
    threshold: 3_000,
    tagline: 'Shijoatli davr — energiya to\'la',
    color: '#FFD494', // orange-soft
    glow: false,
  },
  {
    key: "mash'al",
    index: 5,
    name: "Mash'al",
    threshold: 8_000,
    tagline: 'Boshqalarni ham ruhlantiruvchi',
    color: '#FFA02E', // orange
    glow: false,
  },
  {
    key: 'ziyo',
    index: 6,
    name: 'Ziyo',
    threshold: 20_000,
    tagline: 'Ziyoli shaxs — chuqur bilim',
    color: '#D4F0B4', // green-light
    glow: false,
  },
  {
    key: 'yulduz',
    index: 7,
    name: 'Yulduz',
    threshold: 50_000,
    tagline: 'Tanilgan va hurmat qilinuvchi',
    color: '#9AD872', // green-mid
    glow: true,
  },
  {
    key: 'oy',
    index: 8,
    name: 'Oy',
    threshold: 120_000,
    tagline: 'Mentor — yo\'l ko\'rsatuvchi',
    color: '#468432', // green-dark
    glow: true,
  },
  {
    key: 'quyosh',
    index: 9,
    name: 'Quyosh',
    threshold: 300_000,
    tagline: 'Bilim manbai — nur taratuvchi',
    color: '#FFA02E', // orange — but with gradient + animation in UI
    glow: true,
  },
]

/** Get the user's current level based on their lifetime Nur balance. */
export function getLevelFor(nur: number): NurLevel {
  // Walk from top down — return first level whose threshold is met
  for (let i = NUR_LEVELS.length - 1; i >= 0; i--) {
    const lvl = NUR_LEVELS[i]
    if (lvl && nur >= lvl.threshold) return lvl
  }
  return NUR_LEVELS[0]!
}

/** Get the next level after the current one, or null if already at max. */
export function getNextLevel(currentNur: number): NurLevel | null {
  const current = getLevelFor(currentNur)
  if (current.index >= NUR_LEVELS.length) return null
  return NUR_LEVELS[current.index] ?? null // index is 1-based, array is 0-based
}

/**
 * Progress to the next level as a 0-1 fraction.
 * Returns 1 if user is at max level.
 */
export function getProgressToNext(nur: number): number {
  const current = getLevelFor(nur)
  const next = getNextLevel(nur)
  if (!next) return 1
  const span = next.threshold - current.threshold
  const within = nur - current.threshold
  return Math.max(0, Math.min(1, within / span))
}
