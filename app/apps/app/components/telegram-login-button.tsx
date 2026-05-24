'use client'

import { useState } from 'react'
import { TelegramOtpModal } from '@/components/telegram-otp-modal'

/**
 * "Telegram orqali kirish" button.
 *
 * On click → opens the OTP modal, which handles the full flow
 * (start, poll, consume).
 */
type Props = {
  next?: string
  className?: string
  label?: string
}

export function TelegramLoginButton({
  next = '/dashboard',
  className = '',
  label = 'Telegram orqali kirish',
}: Props) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={[
          'w-full flex items-center justify-center gap-2.5 px-4 py-2.5',
          'bg-[#229ED9] text-white',
          'border border-[#229ED9] hover:bg-[#1d8bc1] hover:border-[#1d8bc1]',
          'rounded-[var(--radius-sm)] transition-all',
          'text-[14px] font-medium',
          className,
        ].join(' ')}
      >
        <TelegramIcon className="w-[18px] h-[18px]" />
        <span>{label}</span>
      </button>
      <TelegramOtpModal
        open={open}
        onClose={() => setOpen(false)}
        next={next}
      />
    </>
  )
}

function TelegramIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path d="M22 4.5 18.5 21.4c-.3 1.2-1 1.5-2 .9l-5.4-4-2.6 2.5c-.3.3-.5.5-1.1.5l.4-5.5L17.7 7c.4-.4-.1-.6-.6-.2L7.5 13l-5.3-1.7c-1.2-.4-1.2-1.2.2-1.7L20.6 3c1-.4 1.8.2 1.4 1.5z" />
    </svg>
  )
}
