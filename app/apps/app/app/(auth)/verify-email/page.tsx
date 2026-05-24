'use client'

import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { AuthCard, Button, toast } from '@ilmmate/ui'
import { emailOtp } from '@/lib/auth-client'
import { trpc } from '@/lib/trpc'

/**
 * /verify-email — 4-digit email verification.
 *
 * Reached right after email/password signup (the OTP plugin already sent
 * a code via sendVerificationOnSignUp). The user types the 4 digits; on
 * success Better-Auth marks emailVerified = true and signs them in, then
 * we forward to onboarding.
 *
 * Symbolic styling — four boxed mono digits, green accent, no imagery.
 */
const OTP_LENGTH = 4
const RESEND_COOLDOWN = 45 // seconds

export default function VerifyEmailPage() {
  const searchParams = useSearchParams()
  const email = searchParams.get('email') ?? ''

  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''))
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const inputsRef = useRef<Array<HTMLInputElement | null>>([])

  const applyReferralMutation = trpc.social.applyReferralCode.useMutation()

  // Focus first box on mount
  useEffect(() => {
    inputsRef.current[0]?.focus()
  }, [])

  // Resend cooldown ticker
  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const code = digits.join('')

  function setDigit(index: number, value: string) {
    // Allow only digits
    const clean = value.replace(/\D/g, '')
    if (clean.length === 0) {
      const next = [...digits]
      next[index] = ''
      setDigits(next)
      return
    }
    // If user pasted multiple digits, distribute them
    if (clean.length > 1) {
      const next = [...digits]
      for (let i = 0; i < clean.length && index + i < OTP_LENGTH; i++) {
        next[index + i] = clean[i]!
      }
      setDigits(next)
      const lastFilled = Math.min(index + clean.length, OTP_LENGTH - 1)
      inputsRef.current[lastFilled]?.focus()
      return
    }
    const next = [...digits]
    next[index] = clean
    setDigits(next)
    if (index < OTP_LENGTH - 1) inputsRef.current[index + 1]?.focus()
  }

  function onKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus()
    }
  }

  async function verify(submittedCode: string) {
    if (submittedCode.length !== OTP_LENGTH) return
    setIsSubmitting(true)
    try {
      const { error } = await emailOtp.verifyEmail({
        email,
        otp: submittedCode,
      })

      if (error) {
        toast.error("Kod noto'g'ri yoki muddati o'tgan")
        setDigits(Array(OTP_LENGTH).fill(''))
        inputsRef.current[0]?.focus()
        setIsSubmitting(false)
        return
      }

      // Apply a stashed referral code, if any (non-blocking)
      try {
        const ref = sessionStorage.getItem('ilmmate:pendingRef')
        if (ref) {
          await applyReferralMutation.mutateAsync({ code: ref }).catch(() => {})
          sessionStorage.removeItem('ilmmate:pendingRef')
        }
      } catch {
        // ignore
      }

      toast.success('Email tasdiqlandi')
      // New session is set — hard navigation so the cookie is picked up.
      window.location.href = '/onboarding/welcome'
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Xatolik yuz berdi")
      setIsSubmitting(false)
    }
  }

  // Auto-submit when all digits are filled
  useEffect(() => {
    if (code.length === OTP_LENGTH && !isSubmitting) {
      void verify(code)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code])

  async function resend() {
    if (cooldown > 0 || !email) return
    try {
      const { error } = await emailOtp.sendVerificationOtp({
        email,
        type: 'email-verification',
      })
      if (error) {
        toast.error("Kodni qayta yuborib bo'lmadi")
        return
      }
      toast.success('Yangi kod yuborildi')
      setCooldown(RESEND_COOLDOWN)
    } catch {
      toast.error("Kodni qayta yuborib bo'lmadi")
    }
  }

  return (
    <AuthCard
      title="Emailingizni tasdiqlang"
      subtitle={
        email
          ? `${email} manziliga 4 xonali kod yubordik`
          : '4 xonali kodni kiriting'
      }
    >
      <div className="space-y-6">
        {/* OTP boxes */}
        <div className="flex justify-center gap-3" dir="ltr">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                inputsRef.current[i] = el
              }}
              type="text"
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              maxLength={OTP_LENGTH}
              value={d}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => onKeyDown(i, e)}
              disabled={isSubmitting}
              className="h-16 w-14 rounded-xl border border-border bg-surface text-center font-mono text-2xl font-semibold text-ink outline-none transition-colors focus:border-green-mid focus:ring-2 focus:ring-green-mid/20 disabled:opacity-50"
              aria-label={`Raqam ${i + 1}`}
            />
          ))}
        </div>

        {/* Manual submit (fallback for when auto-submit is interrupted) */}
        <Button
          type="button"
          className="w-full"
          disabled={code.length !== OTP_LENGTH || isSubmitting}
          onClick={() => verify(code)}
        >
          {isSubmitting ? 'Tekshirilmoqda…' : 'Tasdiqlash'}
        </Button>

        {/* Resend */}
        <div className="text-center text-[13px] text-ink-muted">
          {cooldown > 0 ? (
            <span>
              Kodni qayta yuborish: {cooldown}s
            </span>
          ) : (
            <button
              type="button"
              onClick={resend}
              className="text-green-mid hover:underline"
            >
              Kod kelmadimi? Qayta yuborish
            </button>
          )}
        </div>

        {/* Escape hatch */}
        <p className="text-center text-[12px] text-ink-soft">
          Boshqa email bilan{' '}
          <Link href="/signup" className="text-green-mid hover:underline">
            qaytadan ro'yxatdan o'tish
          </Link>
        </p>
      </div>
    </AuthCard>
  )
}
