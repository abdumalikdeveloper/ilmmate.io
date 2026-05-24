'use client'

import { clientEnv } from '@ilmmate/env/client'
import { GoogleSignInButton } from '@/components/google-signin-button'
import { TelegramLoginButton } from '@/components/telegram-login-button'

/**
 * Social sign-in section — shown above the email/password form.
 *
 * Shows providers conditionally:
 *   - Google: NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true
 *   - Telegram: NEXT_PUBLIC_TELEGRAM_AUTH_ENABLED=true
 *
 * Server-side, each provider gates on its own real secrets:
 *   - Google needs GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET
 *   - Telegram needs TELEGRAM_BOT_TOKEN + TELEGRAM_BOT_USERNAME +
 *     TELEGRAM_WEBHOOK_SECRET
 *
 * The "yoki" divider appears only when at least one provider is shown.
 */
type Props = {
  next?: string
}

export function SocialAuthSection({ next = '/dashboard' }: Props) {
  const googleEnabled = clientEnv.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED
  const telegramEnabled = clientEnv.NEXT_PUBLIC_TELEGRAM_AUTH_ENABLED

  if (!googleEnabled && !telegramEnabled) {
    return null
  }

  return (
    <div className="mb-6 space-y-3">
      {googleEnabled && <GoogleSignInButton next="/auth/post-login" />}
      {telegramEnabled && <TelegramLoginButton next={next} />}
      <div className="relative flex items-center my-5">
        <div className="flex-1 h-px bg-border" />
        <span className="px-3 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-soft">
          yoki
        </span>
        <div className="flex-1 h-px bg-border" />
      </div>
    </div>
  )
}
