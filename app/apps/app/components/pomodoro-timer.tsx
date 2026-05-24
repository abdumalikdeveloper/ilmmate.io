'use client'

import { useState, useEffect, useRef } from 'react'
import { trpc } from '@/lib/trpc'

/**
 * FocusMode — focused study sessions (Pomodoro).
 *
 * Three visual states:
 *   - mini      : small pill bottom-right (collapsed)
 *   - expanded  : large, beautiful centered modal with a big timer + progress
 *                 ring and ambient backdrop
 *
 * 25 min focus + 5 min break. Phase end → soft beep + tab title update.
 * The component name/export stays PomodoroTimer for drop-in compatibility.
 */

type Phase = 'idle' | 'focus' | 'break' | 'paused'

const FOCUS_SECONDS = 25 * 60
const BREAK_SECONDS = 5 * 60

export function PomodoroTimer() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [pausedFrom, setPausedFrom] = useState<'focus' | 'break' | null>(null)
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_SECONDS)
  const [expanded, setExpanded] = useState(false)
  const [completedCycles, setCompletedCycles] = useState(0)

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const originalTitleRef = useRef<string>('')

  const heartbeatMutation = trpc.status.heartbeat.useMutation()
  const clearMutation = trpc.status.clear.useMutation()

  // Heartbeat during focus
  useEffect(() => {
    if (phase !== 'focus') return
    heartbeatMutation.mutate({ activity: 'pomodoro', durationMin: 30 })
    const id = setInterval(
      () => heartbeatMutation.mutate({ activity: 'pomodoro', durationMin: 30 }),
      5 * 60 * 1000,
    )
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  useEffect(() => {
    if (phase === 'idle') clearMutation.mutate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  // Tick
  useEffect(() => {
    if (phase === 'idle' || phase === 'paused') {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      return
    }
    intervalRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          playBeep()
          if (phase === 'focus') {
            setCompletedCycles((c) => c + 1)
            setPhase('break')
            return BREAK_SECONDS
          } else {
            setPhase('focus')
            return FOCUS_SECONDS
          }
        }
        return s - 1
      })
    }, 1000)
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [phase])

  // Tab title
  useEffect(() => {
    if (typeof document === 'undefined') return
    if (!originalTitleRef.current) originalTitleRef.current = document.title
    if (phase === 'focus' || phase === 'break') {
      const min = Math.floor(secondsLeft / 60)
      const sec = secondsLeft % 60
      const label = phase === 'focus' ? '🍅' : '☕'
      document.title = `${label} ${min}:${String(sec).padStart(2, '0')} · ilmmate`
    } else {
      document.title = originalTitleRef.current
    }
    return () => {
      document.title = originalTitleRef.current
    }
  }, [phase, secondsLeft])

  // Lock body scroll when modal open
  useEffect(() => {
    if (typeof document === 'undefined') return
    if (expanded) {
      const prev = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = prev
      }
    }
  }, [expanded])

  const handleStart = () => {
    setPhase('focus')
    setSecondsLeft(FOCUS_SECONDS)
  }
  const handlePause = () => {
    if (phase === 'focus' || phase === 'break') {
      setPausedFrom(phase)
      setPhase('paused')
    } else if (phase === 'paused' && pausedFrom) {
      setPhase(pausedFrom)
      setPausedFrom(null)
    }
  }
  const handleReset = () => {
    setPhase('idle')
    setPausedFrom(null)
    setSecondsLeft(FOCUS_SECONDS)
  }
  const handleSkip = () => {
    playBeep()
    if (phase === 'focus' || (phase === 'paused' && pausedFrom === 'focus')) {
      setCompletedCycles((c) => c + 1)
      setPhase('break')
      setSecondsLeft(BREAK_SECONDS)
      setPausedFrom(null)
    } else if (phase === 'break' || (phase === 'paused' && pausedFrom === 'break')) {
      setPhase('focus')
      setSecondsLeft(FOCUS_SECONDS)
      setPausedFrom(null)
    }
  }

  const isActive = phase === 'focus' || phase === 'break'
  const isFocusColor = phase === 'focus' || pausedFrom === 'focus'
  const totalSeconds =
    phase === 'break' || pausedFrom === 'break' ? BREAK_SECONDS : FOCUS_SECONDS
  const progress = ((totalSeconds - secondsLeft) / totalSeconds) * 100
  const displayMin = Math.floor(secondsLeft / 60)
  const displaySec = secondsLeft % 60
  const timeStr = `${displayMin}:${String(displaySec).padStart(2, '0')}`

  const accent = isFocusColor ? 'var(--color-orange)' : 'var(--color-green-mid)'
  const phaseLabel =
    phase === 'idle'
      ? 'Fokus rejimi'
      : phase === 'paused'
        ? `${pausedFrom === 'focus' ? 'Fokus' : 'Dam olish'} · pauza`
        : phase === 'focus'
          ? 'Fokus'
          : 'Dam olish'

  // ─── Mini pill (collapsed) ───
  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        aria-label="Fokus rejimini ochish"
        className={[
          'fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-pill border px-4 py-2.5 shadow-lg transition-all hover:-translate-y-0.5',
          isActive
            ? isFocusColor
              ? 'border-orange bg-orange text-cream'
              : 'border-green-mid bg-green-mid text-cream'
            : 'border-border bg-cream text-ink hover:border-ink-soft',
        ].join(' ')}
      >
        <span className="text-[14px]">
          {isActive ? (isFocusColor ? '🍅' : '☕') : '⏱'}
        </span>
        <span className="font-display tabular-nums text-[15px] leading-none">
          {isActive ? timeStr : 'Fokus'}
        </span>
      </button>
    )
  }

  // ─── Expanded modal ───
  const R = 130
  const CIRC = 2 * Math.PI * R
  const dashOffset = CIRC * (1 - (isActive || phase === 'paused' ? progress / 100 : 0))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 backdrop-blur-md"
        style={{
          background:
            'radial-gradient(circle at 50% 40%, rgba(26,26,15,0.55), rgba(26,26,15,0.78))',
        }}
        onClick={() => setExpanded(false)}
      />

      {/* Card */}
      <div
        className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-border bg-cream shadow-elevated"
        style={{ animation: 'focus-pop 0.32s var(--ease-out)' }}
      >
        {/* Ambient glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 -top-24 h-48 opacity-60 blur-3xl"
          style={{ background: accent }}
        />

        {/* Header */}
        <div className="relative flex items-center justify-between px-6 pt-5">
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-soft">
            {phaseLabel}
          </span>
          <button
            type="button"
            onClick={() => setExpanded(false)}
            aria-label="Kichraytirish"
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-surface hover:text-ink"
            title="Kichraytirish"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M3 8h10"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        {/* Big timer with progress ring */}
        <div className="relative flex flex-col items-center px-6 py-8">
          <div className="relative" style={{ width: 300, height: 300 }}>
            <svg
              width="300"
              height="300"
              viewBox="0 0 300 300"
              className="absolute inset-0 -rotate-90"
            >
              <circle
                cx="150"
                cy="150"
                r={R}
                fill="none"
                stroke="var(--color-surface)"
                strokeWidth="10"
              />
              <circle
                cx="150"
                cy="150"
                r={R}
                fill="none"
                stroke={accent}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={CIRC}
                strokeDashoffset={dashOffset}
                style={{ transition: 'stroke-dashoffset 1s linear' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className="font-display tabular-nums leading-none"
                style={{ fontSize: 76, color: isActive ? accent : 'var(--color-ink)' }}
              >
                {timeStr}
              </span>
              <span className="mt-3 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-soft">
                {phase === 'idle'
                  ? '25 daqiqa fokus'
                  : isFocusColor
                    ? 'Diqqatni jamlang'
                    : 'Bir oz dam oling'}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="mt-8 w-full">
            {phase === 'idle' ? (
              <button
                type="button"
                onClick={handleStart}
                className="w-full rounded-pill bg-ink py-3.5 text-[14px] font-medium text-cream transition-colors hover:bg-ink-muted"
              >
                Boshlash
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handlePause}
                  className="flex-1 rounded-pill py-3 text-[13px] font-medium text-cream transition-opacity hover:opacity-90"
                  style={{ background: accent }}
                >
                  {phase === 'paused' ? 'Davom etish' : 'Pauza'}
                </button>
                <button
                  type="button"
                  onClick={handleSkip}
                  className="rounded-pill border border-border bg-cream px-5 py-3 text-[13px] font-medium text-ink transition-colors hover:border-ink-soft"
                  title="O'tkazib yuborish"
                >
                  O'tkazish
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-pill border border-border bg-cream px-4 py-3 text-[13px] text-ink-soft transition-colors hover:border-ink-soft hover:text-ink"
                  title="Boshidan"
                >
                  ↺
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-border bg-surface/40 px-6 py-3 text-center">
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft tabular-nums">
            {completedCycles > 0
              ? `Bugun ${completedCycles} ta sikl tugatildi`
              : 'Hali sikl tugatilmagan'}
          </span>
        </div>
      </div>
    </div>
  )
}

// ─── Helpers ──────────────────────────────────────────────

function playBeep() {
  if (typeof window === 'undefined') return
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    oscillator.connect(gain)
    gain.connect(ctx.destination)
    oscillator.type = 'sine'
    oscillator.frequency.value = 880
    gain.gain.setValueAtTime(0.1, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5)
    oscillator.start(ctx.currentTime)
    oscillator.stop(ctx.currentTime + 0.5)
  } catch {
    // silent
  }
}
