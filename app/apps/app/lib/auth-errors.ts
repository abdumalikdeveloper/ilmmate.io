/**
 * Translate Better-Auth error messages to user-friendly Uzbek strings.
 *
 * Better-Auth returns English messages like:
 *   "Invalid email or password"
 *   "User already exists"
 *   "Email not verified"
 *
 * We map common patterns. Unknown errors fall back to a generic message.
 */

const PATTERNS: Array<{ test: RegExp; uz: string }> = [
  // Login errors
  {
    test: /invalid (email|password|credentials)|user not found|wrong password/i,
    uz: 'Email yoki parol noto\'g\'ri',
  },
  {
    test: /email not verified/i,
    uz: 'Email tasdiqlanmagan. Tasdiqlash havolasi yuborildi.',
  },

  // Signup errors
  {
    test: /(user|email).*(already|exists|taken)/i,
    uz: 'Bu email bilan hisob allaqachon mavjud',
  },
  {
    test: /username.*(taken|exists|exist)/i,
    uz: 'Bu username band',
  },
  {
    test: /password.*(short|weak|requirement)/i,
    uz: 'Parol juda zaif. Kamida 8 ta belgi, harf va raqam bo\'lishi kerak',
  },
  {
    test: /invalid email/i,
    uz: 'Email formati noto\'g\'ri',
  },

  // Network / generic
  {
    test: /network|fetch failed|timeout/i,
    uz: 'Tarmoq xatosi. Internetingizni tekshiring va qayta urinib ko\'ring',
  },
  {
    test: /too many|rate limit/i,
    uz: 'Juda ko\'p urinish. Bir oz kutib qayta urinib ko\'ring',
  },
  {
    test: /unauthorized|forbidden|access denied/i,
    uz: 'Ruxsat yo\'q. Iltimos, qayta kiring',
  },
  {
    test: /session.*(expired|invalid)/i,
    uz: 'Sessiya tugadi. Qayta kiring',
  },
]

export function translateAuthError(raw: string | undefined | null): string {
  if (!raw) return 'Noma\'lum xatolik yuz berdi'

  for (const { test, uz } of PATTERNS) {
    if (test.test(raw)) return uz
  }

  // Generic fallback
  return 'Xatolik yuz berdi. Iltimos, qayta urinib ko\'ring'
}
