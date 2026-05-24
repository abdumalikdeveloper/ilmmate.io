'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  AuthCard,
  Button,
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormDescription,
  FormMessage,
  Input,
  PasswordStrength,
  toast,
  uz,
} from '@ilmmate/ui'
import { signUp } from '@/lib/auth-client'
import { trpc } from '@/lib/trpc'
import { translateAuthError } from '@/lib/auth-errors'
import { signupSchema, type SignupValues } from '@/lib/validations'
import { SocialAuthSection } from '@/components/social-auth-section'

/**
 * Signup — email + parol + username.
 *
 * Username availability is checked as the user types (400ms debounce).
 * After successful signup, we force a full navigation to /onboarding/welcome
 * via window.location — router.push doesn't always pick up the brand-new
 * session cookie immediately, which can cause middleware to bounce back.
 */
export default function SignupPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const refCode = searchParams.get('ref') ?? null
  const [usernameToCheck, setUsernameToCheck] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const form = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { username: '', email: '', password: '' },
    mode: 'onBlur',
  })

  const usernameValue = form.watch('username')

  // Debounced username availability — wait 400ms after the user stops typing
  useEffect(() => {
    const timer = setTimeout(() => {
      // Only ping the server if input looks plausible
      if (
        usernameValue &&
        usernameValue.length >= 3 &&
        /^[a-zA-Z0-9_]+$/.test(usernameValue)
      ) {
        setUsernameToCheck(usernameValue)
      } else {
        setUsernameToCheck('')
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [usernameValue])

  const usernameQuery = trpc.auth.checkUsernameAvailable.useQuery(
    { username: usernameToCheck },
    {
      enabled: usernameToCheck.length >= 3,
      staleTime: 30_000,
    },
  )

  const password = form.watch('password')

  async function onSubmit(values: SignupValues) {
    setIsSubmitting(true)
    try {
      const { error } = await signUp.email({
        email: values.email,
        password: values.password,
        name: values.username,
        username: values.username,
      } as Parameters<typeof signUp.email>[0] & { username: string })

      if (error) {
        const msg = error.message ?? ''
        const lower = msg.toLowerCase()
        if (lower.includes('email') && (lower.includes('exist') || lower.includes('taken'))) {
          form.setError('email', { message: uz.form.error_email_taken })
        } else if (lower.includes('username')) {
          form.setError('username', { message: uz.form.error_username_taken })
        } else {
          toast.error(translateAuthError(msg))
        }
        setIsSubmitting(false)
        return
      }

      // With requireEmailVerification, the user is created but cannot
      // sign in yet. Better-Auth (emailOTP plugin, sendVerificationOnSignUp)
      // has already emailed a 4-digit code. Send the user to the verify
      // page. Referral is applied AFTER verification (we stash it).
      if (refCode) {
        try {
          sessionStorage.setItem('ilmmate:pendingRef', refCode)
        } catch {
          // sessionStorage unavailable — ignore, referral is non-critical
        }
      }

      toast.success("Tasdiqlash kodi emailingizga yuborildi")

      // Hard navigation to the verify page with the email in the query.
      window.location.href = `/verify-email?email=${encodeURIComponent(values.email)}`
    } catch (err) {
      toast.error(err instanceof Error ? err.message : uz.form.error_generic)
      setIsSubmitting(false)
    }
  }

  // ─── Username helper text ───
  const usernameHelper = (() => {
    if (!usernameValue || usernameValue.length === 0) {
      return uz.auth.signup.username_hint
    }
    if (usernameValue.length < 3) {
      return uz.auth.signup.username_hint
    }
    if (!/^[a-zA-Z0-9_]+$/.test(usernameValue)) {
      return uz.auth.signup.username_hint
    }
    if (usernameQuery.isLoading || usernameToCheck !== usernameValue) {
      return <span className="text-ink-soft">Tekshirilmoqda…</span>
    }
    if (usernameQuery.data?.available === false) {
      return <span className="text-danger">{uz.form.error_username_taken}</span>
    }
    if (usernameQuery.data?.available === true) {
      return <span className="text-green-mid">✓ Bu nom boʻsh</span>
    }
    return uz.auth.signup.username_hint
  })()

  return (
    <AuthCard
      title={uz.auth.signup.title}
      subtitle={uz.auth.signup.subtitle}
      footer={
        <p>
          {uz.auth.signup.already_have}{' '}
          <Link href="/login" className="font-medium text-green-mid hover:underline">
            {uz.auth.signup.login_link}
          </Link>
        </p>
      }
    >
      <SocialAuthSection next="/dashboard" />
      <Form form={form} onSubmit={form.handleSubmit(onSubmit)}>
        {/* Username */}
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{uz.auth.signup.username_label}</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  placeholder="alisher_k"
                  autoComplete="username"
                />
              </FormControl>
              <FormDescription>{usernameHelper}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Email */}
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{uz.auth.signup.email_label}</FormLabel>
              <FormControl>
                <Input {...field} type="email" placeholder="siz@example.uz" autoComplete="email" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Password */}
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{uz.auth.signup.password_label}</FormLabel>
              <FormControl>
                <Input {...field} type="password" autoComplete="new-password" />
              </FormControl>
              <PasswordStrength password={password ?? ''} />
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" loading={isSubmitting} className="mt-2">
          {uz.auth.signup.submit}
        </Button>

        <p className="mt-3 text-center text-[12px] leading-relaxed text-ink-soft">
          {uz.auth.signup.terms_prefix}{' '}
          <Link href="/terms" className="text-ink-muted hover:underline">
            {uz.auth.signup.terms_link}
          </Link>{' '}
          {uz.auth.signup.terms_and}{' '}
          <Link href="/privacy" className="text-ink-muted hover:underline">
            {uz.auth.signup.privacy_link}
          </Link>
          {uz.auth.signup.terms_suffix}
        </p>
      </Form>
    </AuthCard>
  )
}
