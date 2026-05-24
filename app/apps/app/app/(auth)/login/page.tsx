'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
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
  FormMessage,
  Input,
  toast,
  uz,
} from '@ilmmate/ui'
import { signIn, emailOtp } from '@/lib/auth-client'
import { translateAuthError } from '@/lib/auth-errors'
import { loginSchema, type LoginValues } from '@/lib/validations'
import { SocialAuthSection } from '@/components/social-auth-section'

/**
 * Login — email + parol.
 *
 * Uses hard navigation (window.location.href) after successful sign-in
 * to ensure the new session cookie is included in the next request.
 * Soft navigation via router.push can race with cookie propagation.
 */
export default function LoginPage() {
  const searchParams = useSearchParams()
  const next = searchParams.get('next') ?? '/dashboard'
  const [isSubmitting, setIsSubmitting] = useState(false)

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onBlur',
  })

  async function onSubmit(values: LoginValues) {
    setIsSubmitting(true)
    try {
      const { error } = await signIn.email({
        email: values.email,
        password: values.password,
      })

      if (error) {
        // If the account exists but the email isn't verified yet, send
        // the user to the verification page (and trigger a fresh code).
        const code = (error as { code?: string }).code ?? ''
        const msg = (error.message ?? '').toLowerCase()
        if (
          code === 'EMAIL_NOT_VERIFIED' ||
          msg.includes('not verified') ||
          msg.includes('verify')
        ) {
          try {
            await emailOtp.sendVerificationOtp({
              email: values.email,
              type: 'email-verification',
            })
          } catch {
            // ignore — the verify page also has a resend button
          }
          window.location.href = `/verify-email?email=${encodeURIComponent(values.email)}`
          return
        }
        toast.error(translateAuthError(error.message))
        setIsSubmitting(false)
        return
      }

      // Hard navigation — ensures the new session cookie is picked up
      window.location.href = next
    } catch (err) {
      toast.error(err instanceof Error ? err.message : uz.form.error_generic)
      setIsSubmitting(false)
    }
  }

  return (
    <AuthCard
      title={uz.auth.login.title}
      subtitle={uz.auth.login.subtitle}
      footer={
        <p>
          {uz.auth.login.no_account}{' '}
          <Link href="/signup" className="font-medium text-green-mid hover:underline">
            {uz.auth.login.signup_link}
          </Link>
        </p>
      }
    >
      <SocialAuthSection next={next} />
      <Form form={form} onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{uz.auth.login.email_label}</FormLabel>
              <FormControl>
                <Input {...field} type="email" placeholder="siz@example.uz" autoComplete="email" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <div className="flex items-baseline justify-between">
                <FormLabel>{uz.auth.login.password_label}</FormLabel>
                <Link
                  href="/forgot-password"
                  className="text-[13px] text-ink-muted hover:text-green-mid hover:underline"
                >
                  {uz.auth.login.forgot_password}
                </Link>
              </div>
              <FormControl>
                <Input {...field} type="password" autoComplete="current-password" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" loading={isSubmitting} className="mt-2">
          {uz.auth.login.submit}
        </Button>
      </Form>
    </AuthCard>
  )
}
