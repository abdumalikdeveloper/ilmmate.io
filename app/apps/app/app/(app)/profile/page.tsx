'use client'

import Link from 'next/link'
import { Button } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { NurAvatar } from '@/components/nur-avatar'
import { BadgeCard } from '@/components/badge-card'

/**
 * Profile page with luminance effect.
 *
 * The page background gradually warms up as the user gains Nur:
 *   Uchqun (cream)   → cool, minimal
 *   Shu'la (yellow)  → first hint of warmth
 *   Yog'du → Olov    → yellow glow
 *   Mash'al → Ziyo   → orange/green tones
 *   Yulduz → Oy      → strong green halo
 *   Quyosh           → full radiant gradient
 *
 * Effect implemented via radial gradient from top behind the avatar.
 */
export default function ProfilePage() {
  const statusQuery = trpc.nur.getStatus.useQuery()
  const levelsQuery = trpc.nur.getLevels.useQuery()
  const historyQuery = trpc.nur.getHistory.useQuery({ limit: 20 })
  const meQuery = trpc.auth.me.useQuery()
  const badgesQuery = trpc.social.getBadges.useQuery()
  const referralQuery = trpc.social.getReferralCode.useQuery()

  if (statusQuery.isLoading || !statusQuery.data || !meQuery.data) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <p className="font-mono text-[12px] uppercase tracking-widest text-ink-soft">
          Yuklanmoqda…
        </p>
      </main>
    )
  }

  const status = statusQuery.data
  const me = meQuery.data
  const levels = levelsQuery.data ?? []
  const history = historyQuery.data ?? []

  // Luminance intensity — 0.0 (Uchqun) to 1.0 (Quyosh)
  const intensity = (status.level.index - 1) / 8

  return (
    <main className="relative mx-auto max-w-3xl px-6 py-10 min-h-screen">
      {/* Luminance background — fixed behind content */}
      <div
        className="fixed inset-0 pointer-events-none -z-10"
        style={{
          background: `radial-gradient(ellipse at center top, ${status.level.color}${intensityHex(intensity)} 0%, transparent 50%)`,
        }}
      />
      {status.level.glow ? (
        <div
          className="fixed inset-0 pointer-events-none -z-10"
          style={{
            background: `radial-gradient(circle at 50% 30%, ${status.level.color}22 0%, transparent 35%)`,
          }}
        />
      ) : null}

      {/* Header */}
      <header className="mb-12 flex flex-col items-center text-center">
        <NurAvatar
          size="lg"
          name={me.username ?? me.name ?? me.email}
          src={me.image ?? undefined}
          mode="ring-only"
        />

        <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          Mening profilim
        </p>
        <h1 className="mt-2 font-display text-[40px] leading-tight tracking-tight text-ink">
          {me.username ?? me.name ?? "O'quvchi"}
        </h1>

        {/* Big level badge */}
        <div className="mt-5 flex flex-col items-center">
          <span
            className="inline-flex items-center gap-2 rounded-pill px-4 py-1.5 text-[14px] font-medium"
            style={{
              background: `${status.level.color}33`,
              color: 'var(--color-ink)',
              border: `1px solid ${status.level.color}`,
              boxShadow: status.level.glow
                ? `0 0 24px ${status.level.color}55`
                : undefined,
            }}
          >
            <span
              className="inline-block w-2 h-2 rounded-full"
              style={{
                background: status.level.color,
                boxShadow: status.level.glow
                  ? `0 0 6px ${status.level.color}`
                  : undefined,
              }}
            />
            {status.level.name} darajasi
          </span>
          <p className="mt-3 text-[14px] italic text-ink-muted max-w-sm">
            {status.level.tagline}
          </p>
        </div>

        {/* Progress to next */}
        {status.next ? (
          <div className="mt-7 w-full max-w-xs">
            <div className="flex items-baseline justify-between mb-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
                Keyingi: {status.next.name}
              </span>
              <span className="font-mono text-[11px] text-ink tabular-nums">
                {status.balance} / {status.next.threshold}
              </span>
            </div>
            <div className="h-1.5 rounded-pill bg-surface overflow-hidden">
              <div
                className="h-full rounded-pill transition-all duration-700"
                style={{
                  width: `${status.progressToNext * 100}%`,
                  background: status.next.color,
                }}
              />
            </div>
            <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
              {status.next.nurNeeded.toLocaleString('uz-UZ')} Nur kerak
            </p>
          </div>
        ) : (
          <div className="mt-7">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-orange">
              ★ Eng yuqori daraja ★
            </p>
          </div>
        )}

        {/* Today's earnings */}
        <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
          Bugun: <span className="text-ink">{status.earnedToday}</span> Nur ·
          Jami: <span className="text-ink">{status.balance.toLocaleString('uz-UZ')}</span>
        </p>

        {/* Public profile link */}
        {me.username ? (
          <Link
            href={`/u/${me.username}`}
            className="mt-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft hover:text-ink no-underline"
          >
            @{me.username} — public profil →
          </Link>
        ) : null}
      </header>

      {/* All levels — progression display */}
      <section className="mb-12">
        <p className="mb-5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          Yo'l
        </p>
        <div className="space-y-2">
          {levels.map((lvl) => {
            const isCurrent = lvl.index === status.level.index
            const isPassed = lvl.index < status.level.index
            const isLocked = lvl.index > status.level.index
            return (
              <div
                key={lvl.key}
                className={[
                  'flex items-center gap-4 rounded-[var(--radius-sm)] px-4 py-3 transition-all',
                  isCurrent
                    ? 'bg-surface-card border-2'
                    : 'bg-surface-card border border-border',
                  isLocked ? 'opacity-50' : '',
                ].join(' ')}
                style={{
                  borderColor: isCurrent ? lvl.color : undefined,
                }}
              >
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold"
                  style={{
                    background: isPassed || isCurrent ? lvl.color : 'var(--color-surface)',
                    color: isPassed || isCurrent ? 'var(--color-ink)' : 'var(--color-ink-soft)',
                    border: `1px solid ${isPassed || isCurrent ? lvl.color : 'var(--color-border)'}`,
                    boxShadow: isCurrent && lvl.glow ? `0 0 12px ${lvl.color}66` : undefined,
                  }}
                >
                  {lvl.index}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-display text-[15px] text-ink">
                    {lvl.name}
                  </p>
                  <p className="mt-0.5 text-[12px] text-ink-soft truncate">
                    {lvl.tagline}
                  </p>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft tabular-nums shrink-0">
                  {lvl.threshold.toLocaleString('uz-UZ')}
                </span>
              </div>
            )
          })}
        </div>
      </section>

      {/* Badges */}
      {badgesQuery.data && badgesQuery.data.length > 0 ? (
        <section className="mb-10">
          <div className="mb-4 flex items-baseline justify-between">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
              Yutuqlar
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft tabular-nums">
              {badgesQuery.data.filter((b) => b.unlocked).length} / {badgesQuery.data.length}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {badgesQuery.data.map((b) => (
              <BadgeCard
                key={b.id}
                id={b.id}
                name={b.name}
                icon={b.icon}
                tier={b.tier}
                unlocked={b.unlocked}
                description={b.description}
                unlockedAt={b.unlockedAt}
              />
            ))}
          </div>
        </section>
      ) : null}

      {/* Referral */}
      {referralQuery.data ? (
        <section className="mb-10">
          <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
            Do'st taklif eting
          </p>
          <div className="rounded-[var(--radius)] border border-border bg-surface-card p-6">
            <p className="font-display text-[20px] leading-tight text-ink">
              Har faol do'st uchun <em className="italic text-green-mid">+100 Nur</em>
            </p>
            <p className="mt-2 text-[13px] text-ink-muted leading-relaxed">
              Do'stingiz havola bo'yicha ro'yxatdan o'tib, kamida 1 material yuklab,
              5 ta karta takrorlasa — siz +100 Nur olasiz.
            </p>

            <div className="mt-5 flex items-stretch gap-2">
              <input
                readOnly
                value={referralQuery.data.shareUrl}
                onClick={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 rounded-[var(--radius-sm)] border border-border bg-cream px-3 py-2 text-[13px] text-ink-muted font-mono"
              />
              <button
                onClick={() => {
                  navigator.clipboard.writeText(referralQuery.data.shareUrl)
                  // Simple visual feedback via title; toast is optional
                }}
                className="shrink-0 rounded-[var(--radius-sm)] bg-ink text-cream px-4 py-2 text-[12px] font-medium hover:bg-ink-muted transition-colors"
              >
                Nusxa olish
              </button>
            </div>

            {/* Stats */}
            <div className="mt-5 flex gap-6">
              <div>
                <p className="font-display text-[24px] leading-none text-ink tabular-nums">
                  {referralQuery.data.stats.qualified}
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
                  Faol do'stlar
                </p>
              </div>
              <div>
                <p className="font-display text-[24px] leading-none text-ink-soft tabular-nums">
                  {referralQuery.data.stats.pending}
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
                  Kutilmoqda
                </p>
              </div>
              <div>
                <p className="font-display text-[24px] leading-none text-green-mid tabular-nums">
                  {referralQuery.data.stats.nurEarned}
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
                  Nur olindi
                </p>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Recent activity */}
      {history.length > 0 ? (
        <section className="mb-10">
          <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
            So'nggi Nur harakatlari
          </p>
          <div className="rounded-[var(--radius-sm)] border border-border bg-surface-card overflow-hidden">
            {history.map((tx, idx) => (
              <div
                key={tx.id}
                className={[
                  'flex items-center justify-between gap-3 px-4 py-2.5',
                  idx > 0 ? 'border-t border-border' : '',
                ].join(' ')}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] text-ink">{reasonLabel(tx.reason)}</p>
                  <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft">
                    {new Date(tx.createdAt).toLocaleString('uz-UZ', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <span
                  className="font-display text-[16px] tabular-nums"
                  style={{
                    color: tx.delta > 0 ? 'var(--color-green-mid)' : 'var(--color-danger)',
                  }}
                >
                  {tx.delta > 0 ? '+' : ''}
                  {tx.delta}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="text-center">
        <Link
          href="/dashboard"
          className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft hover:text-ink no-underline"
        >
          ← Bosh sahifaga qaytish
        </Link>
      </div>
    </main>
  )
}

/** Hex alpha for luminance intensity (0-1 → 00-66). */
function intensityHex(intensity: number): string {
  const alpha = Math.round(intensity * 0x66) // max ~40% alpha
  return alpha.toString(16).padStart(2, '0')
}

/** Translate Nur transaction reason into user-friendly Uzbek label. */
function reasonLabel(reason: string): string {
  const labels: Record<string, string> = {
    card_again: 'Karta · Bilmadim',
    card_hard: 'Karta · Qiyin',
    card_good: 'Karta · Yaxshi',
    card_easy: 'Karta · Oson',
    quiz_low: 'Test natijasi (past)',
    quiz_mid: 'Test natijasi (o\'rta)',
    quiz_high: 'Test natijasi (yuqori)',
    daily_streak: 'Kunlik faollik',
    milestone_streak_7: '7 kunlik ketma-ketlik',
    milestone_streak_30: '30 kunlik ketma-ketlik',
    milestone_streak_100: '100 kunlik ketma-ketlik',
    milestone_vark: 'VARK testidan o\'tildi',
    referral_qualified: 'Do\'st taklif qilindi',
  }
  return labels[reason] ?? reason
}
