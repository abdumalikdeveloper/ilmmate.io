'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Telegram OTP login modal.
 *
 * UX:
 *   1. Click "Telegram orqali kirish" → opens this modal
 *   2. Modal calls /start, gets { requestId, deepLink, expiresAt }
 *   3. User clicks "Botni ochish" → Telegram opens with deep link
 *   4. Modal polls /status every 2s
 *   5. When verified → POSTs /consume → cookie set → redirect to `next`
 */

type Props = {
  open: boolean
  onClose: () => void
  next?: string
}

type StartResponse = {
  requestId: string
  code: string
  expiresAt: string
  deepLink: string
}

type StatusResponse = {
  status: 'pending' | 'verified' | 'consumed' | 'expired' | 'unknown'
}

export function TelegramOtpModal({
  open,
  onClose,
  next = '/dashboard',
}: Props) {
  const [phase, setPhase] = useState<
    'starting' | 'waiting' | 'verifying' | 'success' | 'expired' | 'error'
  >('starting')
  const [data, setData] = useState<StartResponse | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [secondsLeft, setSecondsLeft] = useState<number>(0)
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const tickTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startedRef = useRef(false)

  // 1. Start request when modal opens
  useEffect(() => {
    if (!open) {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current)
      if (tickTimerRef.current) clearInterval(tickTimerRef.current)
      pollTimerRef.current = null
      tickTimerRef.current = null
      setPhase('starting')
      setData(null)
      setErrorMsg(null)
      startedRef.current = false
      return
    }

    if (startedRef.current) return
    startedRef.current = true

    void (async () => {
      try {
        const res = await fetch('/api/auth/telegram/start', { method: 'POST' })
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as {
            error?: string
          }
          setErrorMsg(body.error ?? "Kirish so\u2018rovini yaratib bo\u2018lmadi")
          setPhase('error')
          return
        }
        const body = (await res.json()) as StartResponse
        setData(body)
        setPhase('waiting')
      } catch {
        setErrorMsg('Tarmoq xatosi')
        setPhase('error')
      }
    })()
  }, [open])

  // 2. Countdown timer
  useEffect(() => {
    if (!data) return
    const expiresAt = new Date(data.expiresAt).getTime()
    const tick = () => {
      const remaining = Math.max(0, Math.round((expiresAt - Date.now()) / 1000))
      setSecondsLeft(remaining)
      if (remaining === 0 && tickTimerRef.current) {
        clearInterval(tickTimerRef.current)
        tickTimerRef.current = null
      }
    }
    tick()
    tickTimerRef.current = setInterval(tick, 1000)
    return () => {
      if (tickTimerRef.current) clearInterval(tickTimerRef.current)
    }
  }, [data])

  // 3. Poll status
  useEffect(() => {
    if (!data || phase !== 'waiting') return

    const poll = async () => {
      try {
        const res = await fetch(
          `/api/auth/telegram/status?requestId=${encodeURIComponent(data.requestId)}`,
          { cache: 'no-store' },
        )
        if (!res.ok) return
        const body = (await res.json()) as StatusResponse
        if (body.status === 'verified') {
          if (pollTimerRef.current) clearInterval(pollTimerRef.current)
          setPhase('verifying')
          const consumeRes = await fetch('/api/auth/telegram/consume', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ requestId: data.requestId }),
          })
          if (!consumeRes.ok) {
            const cbody = (await consumeRes.json().catch(() => ({}))) as {
              error?: string
            }
            setErrorMsg(cbody.error ?? "Sessiya yaratib bo\u2018lmadi")
            setPhase('error')
            return
          }
          const cbody = (await consumeRes.json().catch(() => ({}))) as {
            redirectTo?: string
          }
          setPhase('success')
          const dest = cbody.redirectTo || next
          setTimeout(() => {
            window.location.href = dest
          }, 600)
        } else if (body.status === 'expired') {
          if (pollTimerRef.current) clearInterval(pollTimerRef.current)
          setPhase('expired')
        }
      } catch {
        // transient errors are tolerated; next tick retries
      }
    }

    pollTimerRef.current = setInterval(poll, 2000)
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current)
    }
  }, [data, phase, next])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-ink/40 backdrop-blur-[3px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-md bg-cream border border-border rounded-[var(--radius)] shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-6 pb-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-soft">
              Kirish
            </p>
            <h2 className="font-display text-[22px] text-ink mt-1 tracking-tight">
              Telegram orqali
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="text-ink-soft hover:text-ink p-1 -mr-1 -mt-1"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path d="M6 6 18 18M18 6 6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 pb-6">
          {phase === 'starting' ? (
            <div className="py-10 text-center">
              <div className="inline-block w-6 h-6 border-2 border-ink-soft border-t-transparent rounded-full animate-spin" />
            </div>
          ) : null}

          {phase === 'error' ? (
            <div className="py-6">
              <p className="text-[14px] text-danger">
                {errorMsg ?? 'Xatolik yuz berdi'}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-4 text-[13px] text-ink-soft hover:text-ink"
              >
                Yopish
              </button>
            </div>
          ) : null}

          {phase === 'expired' ? (
            <div className="py-6">
              <p className="text-[14px] text-ink-muted">
                Vaqt tugadi. Qaytadan urinib ko&rsquo;ring.
              </p>
              <button
                type="button"
                onClick={() => {
                  startedRef.current = false
                  setPhase('starting')
                  setData(null)
                }}
                className="mt-4 w-full px-4 py-2.5 bg-green-mid text-cream rounded-[var(--radius-sm)] text-[14px] font-medium hover:bg-green-deep transition-colors"
              >
                Qayta urinish
              </button>
            </div>
          ) : null}

          {(phase === 'waiting' ||
            phase === 'verifying' ||
            phase === 'success') &&
          data ? (
            <div>
              <ol className="space-y-2 mb-5">
                <Step
                  n={1}
                  active={phase === 'waiting'}
                  done={phase === 'verifying' || phase === 'success'}
                >
                  Botga o&rsquo;ting va <b>Start</b> tugmasini bosing
                </Step>
                <Step
                  n={2}
                  active={phase === 'verifying'}
                  done={phase === 'success'}
                >
                  Sayt avtomatik tasdiqlanadi
                </Step>
                <Step n={3} active={false} done={phase === 'success'}>
                  Tizimga kirasiz
                </Step>
              </ol>

              <a
                href={data.deepLink}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#229ED9] text-white rounded-[var(--radius-sm)] text-[14px] font-medium hover:bg-[#1d8bc1] transition-colors no-underline"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M22 4.5 18.5 21.4c-.3 1.2-1 1.5-2 .9l-5.4-4-2.6 2.5c-.3.3-.5.5-1.1.5l.4-5.5L17.7 7c.4-.4-.1-.6-.6-.2L7.5 13l-5.3-1.7c-1.2-.4-1.2-1.2.2-1.7L20.6 3c1-.4 1.8.2 1.4 1.5z" />
                </svg>
                Telegram botni ochish
              </a>

              <div className="mt-4 text-center">
                {phase === 'waiting' ? (
                  <p className="font-mono text-[11px] text-ink-soft tabular-nums">
                    Sizni kutmoqdamiz... {formatTimer(secondsLeft)}
                  </p>
                ) : null}
                {phase === 'verifying' ? (
                  <p className="font-mono text-[11px] text-green-mid">
                    Tasdiqlanmoqda...
                  </p>
                ) : null}
                {phase === 'success' ? (
                  <p className="font-mono text-[11px] text-green-mid">
                    Muvaffaqiyatli! Yo&rsquo;naltirilmoqda...
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function Step({
  n,
  active,
  done,
  children,
}: {
  n: number
  active: boolean
  done: boolean
  children: React.ReactNode
}) {
  return (
    <li className="flex items-start gap-3">
      <span
        className={[
          'shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono tabular-nums border transition-colors',
          done
            ? 'bg-green-mid border-green-mid text-cream'
            : active
              ? 'border-ink text-ink'
              : 'border-border text-ink-soft',
        ].join(' ')}
      >
        {done ? (
          <svg
            width="10"
            height="10"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
          >
            <path
              d="m5 12 5 5L20 7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          n
        )}
      </span>
      <span
        className={[
          'text-[13px] leading-relaxed',
          done ? 'text-ink-soft' : active ? 'text-ink' : 'text-ink-muted',
        ].join(' ')}
      >
        {children}
      </span>
    </li>
  )
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}
