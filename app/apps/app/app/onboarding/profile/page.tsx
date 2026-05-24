'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Input, OptionCard, toast, uz } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

/**
 * Onboarding profile — multi-step wizard.
 *
 * One question per step with a progress bar and an encouraging "oz qoldi"
 * label. All questions are optional; users can skip individual steps or the
 * whole thing. Answers are collected in state and saved once at the end.
 *
 * Steps: Yosh · Maqom · Sinf/kurs (shartli) · Jinsi · Shahar · Maqsad · Manba
 */

type Role = 'student' | 'university' | 'teacher' | 'other'
type Gender = 'male' | 'female' | 'prefer_not_say'
type Goal = 'exam' | 'growth' | 'curiosity' | 'other'
type Referral = 'instagram' | 'telegram' | 'friend' | 'google' | 'other'

type StepId =
  | 'age'
  | 'role'
  | 'grade'
  | 'gender'
  | 'city'
  | 'goal'
  | 'referral'

/** O'zbekiston hududlari (12 viloyat + Toshkent shahri + Qoraqalpog'iston). */
const UZ_REGIONS = [
  'Toshkent shahri',
  'Toshkent viloyati',
  'Andijon',
  'Buxoro',
  "Farg'ona",
  'Jizzax',
  'Xorazm',
  'Namangan',
  'Navoiy',
  'Qashqadaryo',
  "Qoraqalpog'iston",
  'Samarqand',
  'Sirdaryo',
  'Surxondaryo',
] as const

export default function ProfilePage() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Skip if profile already filled
  const meQuery = trpc.auth.me.useQuery()
  useEffect(() => {
    const me = meQuery.data
    if (!me) return
    const hasAnyProfileData =
      me.age || me.role || me.grade || me.gender || me.city || me.goal || me.referralSource
    if (hasAnyProfileData) {
      window.location.href = '/dashboard'
    }
  }, [meQuery.data])

  // Answers
  const [age, setAge] = useState('')
  const [role, setRole] = useState<Role | ''>('')
  const [grade, setGrade] = useState('')
  const [gender, setGender] = useState<Gender | ''>('')
  const [city, setCity] = useState('')
  const [goal, setGoal] = useState<Goal | ''>('')
  const [referral, setReferral] = useState<Referral | ''>('')

  const [stepIndex, setStepIndex] = useState(0)
  const [direction, setDirection] = useState<'fwd' | 'back'>('fwd')

  const updateMutation = trpc.user.updateProfile.useMutation()
  const skipOnboardingMutation = trpc.vark.skipOnboarding.useMutation()

  // Build the active step list (grade only when role implies it)
  const showGrade = role === 'student' || role === 'university'
  const steps: StepId[] = [
    'age',
    'role',
    ...(showGrade ? (['grade'] as StepId[]) : []),
    'gender',
    'city',
    'goal',
    'referral',
  ]
  const total = steps.length
  const current = steps[Math.min(stepIndex, total - 1)]
  const isLast = stepIndex >= total - 1

  const gradeOptions =
    role === 'student'
      ? ['5', '6', '7', '8', '9', '10', '11']
      : role === 'university'
        ? ['1', '2', '3', '4', '5', '6']
        : []

  const remaining = total - stepIndex - 1
  const progressPct = Math.round(((stepIndex + 1) / total) * 100)

  const encouragement =
    stepIndex === 0
      ? 'Boshladik'
      : remaining === 0
        ? 'Oxirgi savol!'
        : remaining === 1
          ? 'Yana bitta savol qoldi'
          : remaining <= 2
            ? 'Oz qoldi'
            : `Yana ${remaining} ta savol`

  const goNext = () => {
    // Age must be at least 12 if provided
    if (current === 'age' && age && parseInt(age, 10) < 12) {
      return
    }
    if (isLast) {
      void finish(false)
      return
    }
    setDirection('fwd')
    setStepIndex((i) => i + 1)
  }

  const goBack = () => {
    if (stepIndex === 0) return
    setDirection('back')
    setStepIndex((i) => i - 1)
  }

  const finish = async (skipAll: boolean) => {
    setIsSubmitting(true)
    try {
      if (!skipAll) {
        await updateMutation.mutateAsync({
          age: age ? parseInt(age, 10) : undefined,
          role: role || undefined,
          grade: grade || undefined,
          gender: gender || undefined,
          city: city.trim() || undefined,
          goal: goal || undefined,
          referralSource: referral || undefined,
        })
      }
      await skipOnboardingMutation.mutateAsync().catch(() => {})
      window.location.href = '/dashboard'
    } catch (err) {
      toast.error(err instanceof Error ? err.message : uz.form.error_generic)
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-xl flex-col px-6 pt-6 pb-12">
      {/* Progress header */}
      <div className="mb-10">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-green-mid">
            {encouragement}
          </span>
          <span className="font-mono text-[11px] tabular-nums text-ink-soft">
            {stepIndex + 1} / {total}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-pill bg-surface">
          <div
            className="h-full rounded-pill bg-green-mid transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Step content */}
      <div
        key={current}
        className="flex-1"
        style={{
          animation: `${direction === 'fwd' ? 'step-in-right' : 'step-in-left'} 0.32s var(--ease-out)`,
        }}
      >
        {current === 'age' ? (
          <Step
            title="Yoshingiz nechada?"
            subtitle="Materiallarni yoshingizga moslashtirishga yordam beradi."
          >
            <div className="flex flex-col items-center gap-3">
              <div className="relative">
                <input
                  type="number"
                  inputMode="numeric"
                  min={12}
                  max={99}
                  placeholder="17"
                  value={age}
                  onChange={(e) => {
                    // digits only, max 2
                    const v = e.target.value.replace(/\D/g, '').slice(0, 2)
                    setAge(v)
                  }}
                  autoFocus
                  className="no-spinner w-44 rounded-3xl border-2 border-border bg-cream py-6 text-center font-display text-[56px] leading-none text-ink outline-none transition-colors focus:border-green-mid"
                />
                <span className="pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
                  yosh
                </span>
              </div>
              {age && parseInt(age, 10) < 12 ? (
                <p className="mt-6 text-[13px] text-orange">
                  Eng kichik yosh — 12
                </p>
              ) : null}
            </div>
          </Step>
        ) : null}

        {current === 'role' ? (
          <Step title="Hozir kimsiz?" subtitle="O'zingizga mos kontent uchun.">
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 'student' as const, label: "Maktab o'quvchisi" },
                { id: 'university' as const, label: 'Talaba' },
                { id: 'teacher' as const, label: "O'qituvchi" },
                { id: 'other' as const, label: 'Boshqa' },
              ].map((opt) => (
                <OptionCard
                  key={opt.id}
                  selected={role === opt.id}
                  onClick={() => {
                    setRole(opt.id)
                    setGrade('')
                    // auto-advance after a beat
                    setTimeout(goNext, 220)
                  }}
                >
                  {opt.label}
                </OptionCard>
              ))}
            </div>
          </Step>
        ) : null}

        {current === 'grade' ? (
          <Step
            title={role === 'student' ? 'Nechanchi sinf?' : 'Nechanchi kurs?'}
            subtitle="Tanlang."
          >
            <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-5">
              {gradeOptions.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setGrade(g)
                    setTimeout(goNext, 220)
                  }}
                  className={[
                    'flex aspect-square items-center justify-center rounded-2xl border text-center font-display text-[20px] transition-all',
                    grade === g
                      ? 'border-green-mid bg-yellow/15 text-ink'
                      : 'border-border bg-surface-card text-ink-muted hover:border-border-strong hover:-translate-y-0.5',
                  ].join(' ')}
                >
                  {g}
                </button>
              ))}
            </div>
            <p className="mt-3 font-mono text-[11px] text-ink-soft">
              {role === 'student' ? 'sinf' : 'kurs'}
            </p>
          </Step>
        ) : null}

        {current === 'gender' ? (
          <Step title="Jinsingiz" subtitle="Ixtiyoriy.">
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { id: 'male' as const, label: 'Erkak' },
                { id: 'female' as const, label: 'Ayol' },
                { id: 'prefer_not_say' as const, label: 'Aytmayman' },
              ].map((opt) => (
                <OptionCard
                  key={opt.id}
                  selected={gender === opt.id}
                  onClick={() => {
                    setGender(opt.id)
                    setTimeout(goNext, 220)
                  }}
                >
                  {opt.label}
                </OptionCard>
              ))}
            </div>
          </Step>
        ) : null}

        {current === 'city' ? (
          <Step
            title="Qaysi hududdasiz?"
            subtitle="Yaqin atrofdagi hamrohlarni topishga yordam beradi."
          >
            <div className="relative">
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={[
                  'w-full appearance-none rounded-2xl border bg-cream px-4 py-3.5 pr-10 text-[16px] outline-none transition-colors focus:border-green-mid',
                  city ? 'border-border text-ink' : 'border-border text-ink-soft',
                ].join(' ')}
              >
                <option value="" disabled>
                  Tanlang
                </option>
                {UZ_REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {/* Chevron */}
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink-soft">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path
                    d="M3 5l4 4 4-4"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </div>
          </Step>
        ) : null}

        {current === 'goal' ? (
          <Step
            title="ilmmate'ni nima uchun ishlatyapsiz?"
            subtitle="Maqsadingizga moslashamiz."
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {[
                { id: 'exam' as const, label: 'Imtihonga tayyorgarlik' },
                { id: 'growth' as const, label: "Akademik o'sish" },
                { id: 'curiosity' as const, label: 'Qiziqishdan' },
                { id: 'other' as const, label: 'Boshqa sabab' },
              ].map((opt) => (
                <OptionCard
                  key={opt.id}
                  selected={goal === opt.id}
                  onClick={() => {
                    setGoal(opt.id)
                    setTimeout(goNext, 220)
                  }}
                >
                  {opt.label}
                </OptionCard>
              ))}
            </div>
          </Step>
        ) : null}

        {current === 'referral' ? (
          <Step
            title="ilmmate'ni qayerdan eshitdingiz?"
            subtitle="Oxirgi savol."
          >
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {[
                { id: 'instagram' as const, label: 'Instagram' },
                { id: 'telegram' as const, label: 'Telegram' },
                { id: 'friend' as const, label: "Do'st orqali" },
                { id: 'google' as const, label: 'Google' },
                { id: 'other' as const, label: 'Boshqa' },
              ].map((opt) => (
                <OptionCard
                  key={opt.id}
                  selected={referral === opt.id}
                  onClick={() => setReferral(opt.id)}
                >
                  {opt.label}
                </OptionCard>
              ))}
            </div>
          </Step>
        ) : null}
      </div>

      {/* Navigation */}
      <div className="mt-10 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={goBack}
          disabled={stepIndex === 0}
          className="font-mono text-[12px] uppercase tracking-[0.1em] text-ink-soft transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
        >
          ← Orqaga
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => finish(true)}
            disabled={isSubmitting}
            className="text-[13px] text-ink-soft transition-colors hover:text-ink hover:underline disabled:opacity-50"
          >
            O'tkazib yuborish
          </button>
          <Button onClick={goNext} loading={isSubmitting && isLast}>
            {isLast ? 'Yakunlash' : 'Keyingi →'}
          </Button>
        </div>
      </div>
    </div>
  )
}

// ─── Step shell ───
function Step({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <div>
      <h1 className="font-display text-[clamp(26px,4vw,36px)] leading-[1.15] tracking-tight text-ink">
        {title}
      </h1>
      {subtitle ? (
        <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
          {subtitle}
        </p>
      ) : null}
      <div className="mt-8">{children}</div>
    </div>
  )
}
