import Link from 'next/link'
import { headers } from 'next/headers'
import { eq } from '@ilmmate/db'
import { db } from '@ilmmate/db'
import { user as userTable } from '@ilmmate/db/schema'
import { auth } from '@ilmmate/auth/server'
import { Button } from '@ilmmate/ui'
import { NurAvatar } from '@/components/nur-avatar'
import { NurLevelPill } from '@/components/nur-level-pill'
import { MaterialsList } from '@/components/materials-list'
import { StatsStrip } from '@/components/stats-strip'
import { WeeklyRankWidget } from '@/components/weekly-rank-widget'
import { PracticeAndMistakesRow } from '@/components/practice-mistakes-row'
import { RoadmapWidget } from '@/components/roadmap-widget'
import { ClassesWidget } from '@/components/classes-widget'
import { TodayQuestWidget } from '@/components/today-quest-widget'

/**
 * Dashboard — birinchi qatlam.
 *
 * Tarkibi:
 *   Header           Avatar + ism + sub-info + NurCounter
 *   Today's quest    Placeholder — Phase 4 ichida real bo'ladi
 *   Quick actions    4 ta kartochka (yuklash, flashkarta, va h.k.) — disabled
 *   Learning style   VARK natija KARTOCHKASI (agar bor bo'lsa, ko'rsatiladi)
 *                    Yo'q bo'lsa — "Aniqlash" tugmasi
 *   Coming soon      "Tez orada" elementlari
 *
 * Subject (primary subject) UI'da ko'rsatilmaydi — DB'da qoladi, lekin
 * dashboard'da chuqurlashmaslik uchun ko'rinmaydi.
 */
export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() })

  if (!session?.user) {
    return null
  }

  const profile = await db.query.user.findFirst({
    where: eq(userTable.id, session.user.id),
    columns: {
      username: true,
      name: true,
      image: true,
      learningStyleJson: true,
      tier: true,
      nurBalance: true,
      role: true,
      grade: true,
      city: true,
      createdAt: true,
    },
  })

  // Sub-info string (sinf/kurs · shahar)
  const subInfoParts: string[] = []
  if (profile?.role === 'student' && profile?.grade) {
    subInfoParts.push(`${profile.grade}-sinf`)
  } else if (profile?.role === 'university' && profile?.grade) {
    subInfoParts.push(`${profile.grade}-kurs`)
  } else if (profile?.role === 'teacher') {
    subInfoParts.push("O'qituvchi")
  }
  if (profile?.city) subInfoParts.push(profile.city)
  const subInfo = subInfoParts.join(' · ')

  // A real VARK result has scores; the skip sentinel ({skipped:true})
  // does not. Treat the sentinel as "no result" for the CTA.
  const ls = profile?.learningStyleJson as
    | { skipped?: boolean }
    | null
    | undefined
  const hasRealVarkResult = ls != null && ls.skipped !== true

  return (
    <main className="mx-auto max-w-5xl px-6 lg:px-8 py-8 lg:py-10">
      {/* Top bar — greeting + Nur + new material CTA */}
      <header className="mb-8 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <NurAvatar
            size="lg"
            name={profile?.name ?? profile?.username ?? session.user.email}
            src={profile?.image ?? undefined}
            mode="ring-only"
          />
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
              Salom
            </p>
            <h1 className="mt-1 font-display text-[32px] leading-tight tracking-tight text-ink">
              {profile?.username ?? session.user.name ?? "O'quvchi"}
            </h1>
            {subInfo ? (
              <p className="mt-1 text-[13px] text-ink-soft">{subInfo}</p>
            ) : null}
            {/* Level pill — driven client-side; visible below name */}
            <NurLevelPill />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/materials">
            <Button size="md">+ Yangi material</Button>
          </Link>
        </div>
      </header>

      {/* TODAY'S QUEST — primary CTA, "what to do right now" */}
      <TodayQuestWidget />

      {/* MAIN: Materials list with Continue card + Javon */}
      <MaterialsList />

      {/* Active roadmap — only shown if user has one */}
      <RoadmapWidget />

      {/* Classes I'm in */}
      <ClassesWidget />

      {/* Quick Practice + Mistakes + Saved shortcuts */}
      <PracticeAndMistakesRow />

      {/* My weekly rank — links to leaderboard */}
      <div className="mb-6">
        <WeeklyRankWidget />
      </div>

      {/* Stats strip — minimal, secondary */}
      <StatsStrip />

      {/* VARK CTA — shown when there is no real VARK result.
          A `{skipped:true}` sentinel counts as "no result" for display
          (so we still offer the test), even though routing treats it as
          onboarded. */}
      {!hasRealVarkResult ? (
        <section className="mb-10 rounded-[var(--radius)] border border-dashed border-border bg-surface-card p-7">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
                Tavsiya
              </p>
              <h3 className="mt-1 font-display text-[20px] leading-tight tracking-tight text-ink">
                O'rganish uslubingizni aniqlang
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-muted max-w-prose">
                VARK testidan o'tib, qaysi uslub sizga mos kelishini bilib oling. 5 daqiqa atrofida.
              </p>
            </div>
            <Link href="/onboarding/vark?from=dashboard">
              <Button size="sm">Testni boshlash →</Button>
            </Link>
          </div>
        </section>
      ) : null}
    </main>
  )
}
