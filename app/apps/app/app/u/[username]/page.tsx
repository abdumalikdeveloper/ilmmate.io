'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Avatar } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'
import { useSession } from '@/lib/auth-client'
import { BadgeCard } from '@/components/badge-card'
import { FollowButton } from '@/components/follow-button'

/**
 * Public profile — viewable by anyone (no auth required).
 *
 * Shows:
 *   - Username, name, member-since
 *   - Current level (ring + name, NO Nur balance)
 *   - Current + longest streak
 *   - Unlocked badges (locked ones hidden — "what they have")
 *
 * Hides EVERYTHING sensitive: email, exact Nur balance, VARK results, etc.
 */
export default function PublicProfilePage() {
  const params = useParams<{ username: string }>()
  const username = params.username

  const { data: session } = useSession()
  const isLoggedIn = !!session?.user

  const query = trpc.social.getPublicProfile.useQuery({ username })
  const followStatus = trpc.follow.getStatus.useQuery({ username })
  const statusQuery = trpc.status.getByUsername.useQuery(
    { username },
    { refetchInterval: 60_000 }, // refresh every minute
  )

  if (query.isLoading) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-16">
        <p className="font-mono text-[12px] uppercase tracking-widest text-ink-soft text-center">
          Yuklanmoqda…
        </p>
      </main>
    )
  }

  if (!query.data) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-16 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          404
        </p>
        <h1 className="mt-3 font-display text-[32px] leading-tight text-ink">
          Bunday foydalanuvchi <em className="italic text-ink-soft">topilmadi</em>
        </h1>
        <p className="mt-3 text-[14px] text-ink-muted">
          @{username} — bu username mavjud emas.
        </p>
        <Link
          href="/dashboard"
          className="mt-8 inline-block font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft hover:text-ink no-underline"
        >
          ← Bosh sahifaga
        </Link>
      </main>
    )
  }

  const u = query.data
  const intensity = (u.level.index - 1) / 8

  return (
    <main className="relative mx-auto max-w-2xl px-6 py-12 min-h-screen">
      {/* Luminance background based on level */}
      <div
        className="fixed inset-0 pointer-events-none -z-10"
        style={{
          background: `radial-gradient(ellipse at center top, ${u.level.color}${intensityHex(intensity)} 0%, transparent 50%)`,
        }}
      />

      {/* Header */}
      <header className="text-center mb-10">
        {/* Avatar with level ring */}
        <div className="mx-auto inline-flex relative" style={{ width: 96, height: 96 }}>
          <svg
            width={96}
            height={96}
            className="absolute inset-0"
            style={{ transform: 'rotate(-90deg)' }}
          >
            <circle
              cx={48}
              cy={48}
              r={45}
              fill="none"
              stroke={u.level.color}
              strokeWidth={3}
              strokeLinecap="round"
              style={{
                filter: u.level.glow
                  ? `drop-shadow(0 0 6px ${u.level.color})`
                  : undefined,
              }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <Avatar size="lg" name={u.name} src={u.image ?? undefined} />
          </div>
        </div>

        <h1 className="mt-5 font-display text-[32px] leading-tight tracking-tight text-ink">
          @{u.username}
        </h1>
        <p className="mt-1 text-[14px] text-ink-muted">{u.name}</p>

        {/* Level badge */}
        <div className="mt-5 inline-flex items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-[13px] font-medium"
            style={{
              background: `${u.level.color}33`,
              color: 'var(--color-ink)',
              border: `1px solid ${u.level.color}`,
            }}
          >
            <span
              className="inline-block w-1.5 h-1.5 rounded-full"
              style={{ background: u.level.color }}
            />
            {u.level.name}
          </span>
        </div>

        {/* Follow stats + button */}
        {followStatus.data ? (
          <div className="mt-5 flex flex-col items-center gap-3">
            <div className="flex items-center gap-6">
              <Link
                href={`/u/${username}/followers`}
                className="text-center no-underline hover:opacity-80"
              >
                <p className="font-display text-[20px] text-ink tabular-nums leading-none">
                  {followStatus.data.followersCount}
                </p>
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft mt-1">
                  Kuzatuvchi
                </p>
              </Link>
              <Link
                href={`/u/${username}/following`}
                className="text-center no-underline hover:opacity-80"
              >
                <p className="font-display text-[20px] text-ink tabular-nums leading-none">
                  {followStatus.data.followingCount}
                </p>
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft mt-1">
                  Kuzatadi
                </p>
              </Link>
            </div>
            {!followStatus.data.isSelf ? (
              <FollowButton
                username={username}
                status={followStatus.data}
                onChange={() => followStatus.refetch()}
              />
            ) : null}
          </div>
        ) : null}

        <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
          {formatMemberSince(u.memberSince)}
        </p>

        {/* Now studying status */}
        {statusQuery.data ? (
          <div className="mt-4 inline-flex items-center gap-2 rounded-pill border border-green-mid bg-green-light/30 px-3 py-1.5">
            <span
              className="inline-block w-1.5 h-1.5 rounded-full bg-green-mid"
              style={{ animation: 'pulse 2s ease-in-out infinite' }}
            />
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-green-dark">
              Hozir o'rganmoqda · {activityLabel(statusQuery.data.activity)}
            </span>
          </div>
        ) : null}
      </header>

      {/* Streak stats */}
      <section className="mb-10 grid grid-cols-2 gap-3">
        <div className="rounded-[var(--radius-sm)] border border-border bg-surface-card px-5 py-4 text-center">
          <p className="font-display text-[28px] leading-none text-ink tabular-nums">
            {u.currentStreak}
          </p>
          <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
            Joriy ketma-ketlik
          </p>
        </div>
        <div className="rounded-[var(--radius-sm)] border border-border bg-surface-card px-5 py-4 text-center">
          <p className="font-display text-[28px] leading-none text-ink tabular-nums">
            {u.longestStreak}
          </p>
          <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
            Eng uzun ketma-ketlik
          </p>
        </div>
      </section>

      {/* Badges */}
      {u.badges.length > 0 ? (
        <section className="mb-10">
          <div className="mb-4 flex items-baseline justify-between">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
              Yutuqlar
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-soft tabular-nums">
              {u.badges.length} / {u.totalBadges}
            </p>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {u.badges.map((b) => (
              <BadgeCard
                key={b.id}
                id={b.id}
                name={b.name}
                icon={b.icon}
                tier={b.tier}
                unlocked={true}
                description={b.description}
                unlockedAt={b.unlockedAt}
              />
            ))}
          </div>
        </section>
      ) : (
        <section className="mb-10">
          <p className="text-center text-[13px] text-ink-soft">
            Bu foydalanuvchi hali yutuq qo'lga kiritmagan.
          </p>
        </section>
      )}

      {isLoggedIn ? (
        <div className="mt-12 text-center">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-[13px] text-ink-muted hover:text-ink no-underline"
          >
            ← Bosh sahifaga qaytish
          </Link>
        </div>
      ) : (
        <div className="mt-12 text-center">
          <p className="text-[13px] text-ink-muted mb-3">
            Siz ham o'zingiz uchun profil yaratmoqchimisiz?
          </p>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 rounded-pill bg-ink text-cream px-5 py-2.5 text-[13px] font-medium no-underline hover:bg-ink-muted transition-colors"
          >
            ilmmate'ga qo'shilish →
          </Link>
        </div>
      )}
    </main>
  )
}

function intensityHex(intensity: number): string {
  const alpha = Math.round(intensity * 0x66)
  return alpha.toString(16).padStart(2, '0')
}

function formatMemberSince(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return `${d.toLocaleString('uz-UZ', { month: 'long', year: 'numeric' })}'dan beri`
}

function activityLabel(activity: string): string {
  switch (activity) {
    case 'pomodoro':
      return 'Pomodoro'
    case 'review':
      return 'Karta takrori'
    case 'quiz':
      return 'Test'
    case 'reading':
      return "O'qish"
    default:
      return activity
  }
}
