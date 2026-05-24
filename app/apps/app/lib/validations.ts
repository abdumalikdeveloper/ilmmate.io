import { z } from 'zod'

/**
 * Form validation schemas. Shared between client (React Hook Form) and
 * server (tRPC procedures use the same constraints).
 *
 * Error messages are in Uzbek — they bubble up to <FormMessage /> directly.
 */

// Username: 3-20 chars, alphanumeric + underscore. Lowercase recommended
// but not enforced (display preserves case).
export const usernameSchema = z
  .string()
  .min(3, "Foydalanuvchi nomi kamida 3 ta belgi bo'lsin")
  .max(20, "Foydalanuvchi nomi 20 ta belgidan oshmasin")
  .regex(/^[a-zA-Z0-9_]+$/, 'Faqat harf, raqam va pastki chiziq (_)')

// Email: standard. Browsers/typo'lar uchun yumshoq xato matni.
export const emailSchema = z
  .string()
  .min(1, 'Email manzilini kiriting')
  .email("To'g'ri email manzilini kiriting")

// Parol: DECISIONS.md §16 — min 8 belgi, complexity rag'batlantiriladi.
export const passwordSchema = z
  .string()
  .min(8, "Parol kamida 8 ta belgidan iborat bo'lsin")
  .max(128, "Parol juda uzun")

// ─── Signup ───
export const signupSchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
})

export type SignupValues = z.infer<typeof signupSchema>

// ─── Login ───
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Parolni kiriting'),
})

export type LoginValues = z.infer<typeof loginSchema>

// ─── Forgot password ───
export const forgotSchema = z.object({
  email: emailSchema,
})

export type ForgotValues = z.infer<typeof forgotSchema>
