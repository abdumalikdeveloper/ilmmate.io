'use client'

import { useState } from 'react'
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
import { forgetPassword } from '@/lib/auth-client'
import { forgotSchema, type ForgotValues } from '@/lib/validations'

/**
 * Forgot password — always shows the same success message regardless of
 * whether the email exists. This prevents email enumeration.
 *
 * Better-Auth sends the actual reset email (Phase 3 v1: logs to console;
 * Phase 6+: integrates Resend).
 */
export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const form = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
    mode: 'onBlur',
  })

  async function onSubmit(values: ForgotValues) {
    setIsSubmitting(true)
    try {
      await forgetPassword({
        email: values.email,
        redirectTo: '/reset-password',
      })
      // Always say "sent" — don't reveal whether the email exists
      setSent(true)
    } catch {
      // Even on error, show the generic success message
      setSent(true)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (sent) {
    return (
      <AuthCard
        title={uz.auth.forgot.sent_title}
        subtitle={uz.auth.forgot.sent_body}
        footer={
          <Link href="/login" className="font-medium text-green-mid hover:underline">
            ← {uz.auth.forgot.back_to_login}
          </Link>
        }
      >
        <div className="rounded-[var(--radius-sm)] border border-green-mid/20 bg-green-light/15 px-4 py-3">
          <p className="text-[13px] text-ink-muted leading-relaxed">
            Spam papkasini ham tekshiring. Havola 1 soat ichida amal qiladi.
          </p>
        </div>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title={uz.auth.forgot.title}
      subtitle={uz.auth.forgot.subtitle}
      footer={
        <Link href="/login" className="font-medium text-green-mid hover:underline">
          ← {uz.auth.forgot.back_to_login}
        </Link>
      }
    >
      <Form form={form} onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{uz.auth.forgot.email_label}</FormLabel>
              <FormControl>
                <Input {...field} type="email" placeholder="siz@example.uz" autoComplete="email" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" loading={isSubmitting} className="mt-2">
          {uz.auth.forgot.submit}
        </Button>
      </Form>
    </AuthCard>
  )
}
