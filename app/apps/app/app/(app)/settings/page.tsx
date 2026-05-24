'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { useTheme, type ThemeChoice } from '@/components/theme-provider'
import { LoadingState } from '@/components/loading-state'

/**
 * /settings — user settings.
 *
 * Sections: Profil · Tema · Til · Bildirishnoma · Akkaunt.
 * Theme writes through ThemeProvider (light/dark/system).
 */
export default function SettingsPage() {
  const meQuery = trpc.user.me.useQuery()
  const { choice, setChoice } = useTheme()

  if (meQuery.isLoading) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-10">
        <LoadingState label="Sozlamalar yuklanmoqda…" />
      </main>
    )
  }

  const me = meQuery.data

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-green-mid">
          ilmmate
        </p>
        <h1 className="mt-1 font-display text-[34px] leading-tight tracking-tight text-ink">
          Sozlamalar
        </h1>
        <p className="mt-2 text-[14px] text-ink-muted">
          Hisobingiz va ilova ko'rinishini boshqaring
        </p>
      </header>

      <div className="space-y-5">
        <ProfileSection me={me} />
        <ThemeSection choice={choice} setChoice={setChoice} />
        <LanguageSection />
        <NotificationSection />
        <AccountSection />
      </div>
    </main>
  )
}

// ─── Section shell ───
function Section({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface-card p-6 shadow-[0_1px_2px_rgba(26,26,15,0.03)]">
      <h2 className="font-display text-[21px] leading-tight text-ink">
        {title}
      </h2>
      {description ? (
        <p className="mt-1.5 text-[13px] text-ink-muted">{description}</p>
      ) : null}
      <div className="mt-5">{children}</div>
    </section>
  )
}

// ─── Profil ───
function ProfileSection({
  me,
}: {
  me: { name?: string | null; username?: string | null; city?: string | null } | undefined
}) {
  const utils = trpc.useUtils()
  const [city, setCity] = useState(me?.city ?? '')

  const update = trpc.user.updateProfile.useMutation({
    onSuccess: () => {
      toast.success('Profil yangilandi')
      utils.user.me.invalidate()
    },
    onError: (e) => toast.error(e.message),
  })

  return (
    <Section title="Profil" description="Asosiy ma'lumotlaringiz">
      <div className="space-y-4">
        <Field label="Ism">
          <p className="text-[14px] text-ink">{me?.name ?? '—'}</p>
        </Field>
        <Field label="Foydalanuvchi nomi">
          <p className="text-[14px] text-ink">@{me?.username ?? '—'}</p>
        </Field>
        <Field label="Shahar">
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Shahringiz"
            className="w-full rounded-xl border border-border bg-cream px-3.5 py-2.5 text-[14px] text-ink outline-none transition-colors placeholder:text-ink-soft focus:border-green-mid"
          />
        </Field>
        <Button
          onClick={() => update.mutate({ city: city.trim() || undefined })}
          disabled={update.isPending || city === (me?.city ?? '')}
        >
          {update.isPending ? 'Saqlanmoqda…' : 'Saqlash'}
        </Button>
      </div>
    </Section>
  )
}

// ─── Tema ───
function ThemeSection({
  choice,
  setChoice,
}: {
  choice: ThemeChoice
  setChoice: (c: ThemeChoice) => void
}) {
  const options: { value: ThemeChoice; label: string; hint: string }[] = [
    { value: 'light', label: "Yorug'", hint: 'Doim yorug' },
    { value: 'dark', label: "Qorong'u", hint: 'Doim qorong' },
    { value: 'system', label: 'Tizim', hint: 'Qurilmaga mos' },
  ]
  return (
    <Section title="Tema" description="Ko'rinish rejimini tanlang">
      <div className="grid grid-cols-3 gap-3">
        {options.map((o) => (
          <button
            key={o.value}
            onClick={() => setChoice(o.value)}
            className={[
              'group relative flex flex-col items-center gap-3 rounded-2xl border-2 px-3 py-5 transition-all',
              choice === o.value
                ? 'border-green-mid bg-green-mid/8'
                : 'border-border bg-cream hover:border-border-strong hover:-translate-y-0.5',
            ].join(' ')}
          >
            <ThemeSwatch theme={o.value} active={choice === o.value} />
            <span className="text-[13px] font-medium text-ink">{o.label}</span>
            {choice === o.value ? (
              <span className="absolute right-2.5 top-2.5 flex h-4 w-4 items-center justify-center rounded-full bg-green-mid">
                <svg width="9" height="9" viewBox="0 0 10 10" fill="none">
                  <path
                    d="M2 5l2 2 4-4"
                    stroke="white"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </Section>
  )
}

function ThemeSwatch({
  theme,
  active,
}: {
  theme: ThemeChoice
  active: boolean
}) {
  const ring = active ? 'ring-2 ring-green-mid/30' : ''
  if (theme === 'light') {
    return (
      <span
        className={`h-11 w-11 rounded-full border border-border-strong bg-[#FFFDF4] ${ring}`}
      />
    )
  }
  if (theme === 'dark') {
    return (
      <span
        className={`h-11 w-11 rounded-full border border-border-strong bg-[#16170F] ${ring}`}
      />
    )
  }
  // System — clean half light / half dark split via two stacked halves
  return (
    <span
      className={`relative h-11 w-11 overflow-hidden rounded-full border border-border-strong ${ring}`}
    >
      <span className="absolute inset-0 bg-[#FFFDF4]" />
      <span
        className="absolute inset-0 bg-[#16170F]"
        style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
      />
    </span>
  )
}

// ─── Til ───
function LanguageSection() {
  return (
    <Section title="Til" description="Interfeys tili">
      <div className="flex items-center justify-between rounded-xl border border-border bg-cream px-4 py-3">
        <span className="text-[14px] text-ink">O'zbekcha</span>
        <span className="font-mono text-[10px] uppercase tracking-wide text-ink-soft">
          Tanlangan
        </span>
      </div>
      <p className="mt-2 text-[12px] text-ink-soft">
        Boshqa tillar tez orada qo'shiladi.
      </p>
    </Section>
  )
}

// ─── Bildirishnoma ───
function NotificationSection() {
  // Local-only preferences (persisted to localStorage). Backend wiring can
  // come later; for now this lets users express their preference.
  const [dm, setDm] = useState(true)
  const [achievements, setAchievements] = useState(true)
  const [reminders, setReminders] = useState(true)

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('ilmmate-notif') || '{}')
      if (typeof saved.dm === 'boolean') setDm(saved.dm)
      if (typeof saved.achievements === 'boolean') setAchievements(saved.achievements)
      if (typeof saved.reminders === 'boolean') setReminders(saved.reminders)
    } catch {
      // ignore
    }
  }, [])

  function save(next: Partial<{ dm: boolean; achievements: boolean; reminders: boolean }>) {
    const merged = { dm, achievements, reminders, ...next }
    try {
      localStorage.setItem('ilmmate-notif', JSON.stringify(merged))
    } catch {
      // ignore
    }
  }

  return (
    <Section title="Bildirishnoma" description="Qaysi xabarlarni olasiz">
      <div className="space-y-1">
        <Toggle
          label="Shaxsiy xabarlar"
          checked={dm}
          onChange={(v) => {
            setDm(v)
            save({ dm: v })
          }}
        />
        <Toggle
          label="Yutuqlar (daraja, nishon)"
          checked={achievements}
          onChange={(v) => {
            setAchievements(v)
            save({ achievements: v })
          }}
        />
        <Toggle
          label="Takrorlash eslatmalari"
          checked={reminders}
          onChange={(v) => {
            setReminders(v)
            save({ reminders: v })
          }}
        />
      </div>
    </Section>
  )
}

// ─── Akkaunt ───
function AccountSection() {
  return (
    <Section title="Akkaunt" description="Hisobingizni boshqarish">
      <div className="space-y-2">
        <Link
          href="/dashboard"
          className="block rounded-xl border border-border bg-cream px-4 py-3 text-[14px] text-ink no-underline transition-colors hover:border-ink-soft"
        >
          Bosh sahifaga qaytish
        </Link>
        <p className="px-1 text-[12px] text-ink-soft">
          Hisobni o'chirish yoki ma'lumotlarni eksport qilish uchun qo'llab-quvvatlash bilan bog'laning.
        </p>
      </div>
    </Section>
  )
}

// ─── Small UI helpers ───
function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
        {label}
      </label>
      {children}
    </div>
  )
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between py-2.5 text-left"
    >
      <span className="text-[14px] text-ink">{label}</span>
      <span
        className={[
          'relative h-6 w-11 rounded-full transition-colors',
          checked ? 'bg-green-mid' : 'bg-border-strong',
        ].join(' ')}
      >
        <span
          className={[
            'absolute top-0.5 h-5 w-5 rounded-full bg-cream shadow-sm transition-transform',
            checked ? 'translate-x-[22px]' : 'translate-x-0.5',
          ].join(' ')}
        />
      </span>
    </button>
  )
}
