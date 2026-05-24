import { AuraRing, Avatar, SparkIcon } from '@ilmmate/ui'
import { content } from '@/lib/marketing-content'
import { SectionTag } from '@/components/section-tag'
import { ScrollReveal } from '@/components/scroll-reveal'
import type { Aura } from '@ilmmate/ui'

/**
 * Social — hamjamiyat sektsiyasi.
 *
 * Yangilanishlar:
 *  - Live activity feed endi STATIK — siklik almashish yo'q. 4 ta misol
 *    sokin ko'rsatiladi, har biri o'z vaqti bilan (3 daq oldin, 12 daq...).
 *  - Cycling animation tinchsizlantirar edi — endi cards' tinchligi ustun.
 *  - Yagona harakat: live-dot pulsatsiyasi yuqorida.
 */
export function Social() {
  return (
    <section id="social" className="bg-surface py-24 md:py-32">
      <div className="mx-auto max-w-[1280px] px-6 md:px-12">
        {/* Header */}
        <ScrollReveal>
          <header className="mb-10 max-w-[680px]">
            <SectionTag>{content.social.tag}</SectionTag>
            <h2 className="font-display text-[clamp(36px,4.5vw,56px)] leading-[1.1] tracking-tight text-ink">
              {content.social.title.part1}{' '}
              <em className="italic text-green-mid">{content.social.title.emphasis}</em>
            </h2>
            <p className="mt-4 max-w-[560px] text-[17px] leading-[1.7] text-ink-muted">
              {content.social.description}
            </p>
          </header>
        </ScrollReveal>

        {/* Activity feed — static */}
        <ScrollReveal>
          <div className="mb-10">
            <ActivityFeed />
          </div>
        </ScrollReveal>

        {/* Cards grid */}
        <ScrollReveal stagger>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <SocialCard data={content.social.cards[0]} accent="lang">
              <div className="mt-5">
                <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
                  Faol o'qish do'stlari
                </p>
                <div className="flex items-center gap-2">
                  <Avatar size="sm" aura="it" name="A" />
                  <Avatar size="sm" aura="econ" name="B" />
                  <Avatar size="sm" aura="lang" name="C" />
                  <Avatar size="sm" aura="sci" name="D" />
                  <Avatar size="sm" aura="hum" name="E" />
                  <Avatar size="sm" aura="math" name="F" />
                  <span className="ml-3 text-[13px] text-ink-soft">+ minglab o'quvchi</span>
                </div>
              </div>
            </SocialCard>

            <SocialCard data={content.social.cards[1]} accent="hum">
              <div className="mt-5 flex flex-col gap-1.5">
                <LeaderboardRow rank={1} name="Alisher K." subject="Matematika" streak={14} xp={1840} highlighted />
                <LeaderboardRow rank={2} name="Zarina N." subject="Biologiya" streak={9} xp={1620} />
                <LeaderboardRow rank={3} name="Otabek T." subject="Fizika" streak={6} xp={1390} />
                <LeaderboardRow rank={4} name="Madina R." subject="Kimyo" streak={11} xp={1280} />
              </div>
            </SocialCard>

            <SocialCard data={content.social.cards[2]} accent="econ">
              <div className="mt-5 flex flex-col gap-2">
                <RoomTile name="IELTS tayyorgarlik" count={12} live />
                <RoomTile name="Kimyo (11-sinf)" count={7} live />
                <RoomTile name="CS50 dasturlash" count={24} live />
              </div>
            </SocialCard>

            <SocialCard data={content.social.cards[3]} accent="it">
              <div className="mt-5">
                <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
                  Aura'lar — fan yo'nalishlari
                </p>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                  {(['it', 'econ', 'lang', 'sci', 'hum', 'math'] as const).map((aura) => (
                    <div key={aura} className="flex flex-col items-center gap-1.5">
                      <AuraRing aura={aura} size={44} intensity={0.85} animated={false} />
                      <span className="font-mono text-[10px] uppercase tracking-wider text-ink-soft">
                        {aura}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </SocialCard>
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}

// ─── Sub-components ─────────────────────────────────────────

type SocialCardData = (typeof content.social.cards)[number]

function SocialCard({
  data,
  accent,
  children,
}: {
  data: SocialCardData
  accent: Aura
  children?: React.ReactNode
}) {
  const accentMap: Record<Aura, string> = {
    it: 'var(--color-aura-it)',
    econ: 'var(--color-aura-econ)',
    lang: 'var(--color-aura-lang)',
    sci: 'var(--color-aura-sci)',
    hum: 'var(--color-aura-hum)',
    math: 'var(--color-aura-math)',
  }

  return (
    <article className="relative flex flex-col overflow-hidden rounded-[var(--radius)] border border-border bg-surface-card p-7 transition-all duration-300 hover:border-border-strong hover:shadow-soft">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-[2px]"
        style={{ background: accentMap[accent] }}
      />

      <div className="mb-3 flex items-start gap-3">
        <span
          aria-hidden
          className="inline-flex h-12 w-12 items-center justify-center rounded-[var(--radius-sm)]"
          style={{
            backgroundColor: `color-mix(in srgb, ${accentMap[accent]} 14%, transparent)`,
            color: accentMap[accent],
          }}
        >
          <SparkIcon size={22} />
        </span>
        <div>
          <h3 className="font-display text-[22px] leading-tight tracking-tight text-ink">
            {data.title}
          </h3>
          <p className="mt-0.5 text-[13px] text-ink-soft">{data.sub}</p>
        </div>
      </div>
      <p className="text-[15px] leading-[1.65] text-ink-muted">{data.body}</p>
      <div className="mt-auto">{children}</div>
    </article>
  )
}

function LeaderboardRow({
  rank,
  name,
  subject,
  streak,
  xp,
  highlighted,
}: {
  rank: number
  name: string
  subject: string
  streak: number
  xp: number
  highlighted?: boolean
}) {
  return (
    <div
      className={[
        'flex items-center gap-3 rounded-[var(--radius-sm)] border px-3 py-2',
        highlighted
          ? 'border-orange/40 bg-yellow/25'
          : 'border-border bg-cream',
      ].join(' ')}
    >
      <span
        className={[
          'font-mono text-[12px] font-medium',
          highlighted ? 'text-orange' : 'text-ink-soft',
        ].join(' ')}
      >
        #{rank}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-medium text-ink truncate">{name}</p>
        <p className="text-[11px] text-ink-soft truncate">
          {subject} · {streak} kun ketma-ket
        </p>
      </div>
      <span className="font-mono text-[12px] font-medium text-ink shrink-0">{xp} nur</span>
    </div>
  )
}

function RoomTile({ name, count, live }: { name: string; count: number; live?: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-[var(--radius-sm)] border border-border bg-cream px-4 py-2.5 transition-colors hover:border-green-mid/40">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-ink truncate">{name}</p>
        <p className="text-[11px] text-ink-soft">{count} ishtirokchi</p>
      </div>
      {live ? (
        <span className="inline-flex items-center gap-1.5 shrink-0">
          <span aria-hidden className="live-dot h-1.5 w-1.5 rounded-full bg-green-mid" />
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-green-mid">
            Faol
          </span>
        </span>
      ) : null}
    </div>
  )
}

/**
 * ActivityFeed — statik 4 ta misol, siklik almashish yo'q.
 * Vaqt belgilari ("3 daq oldin") jonliyat hissini saqlaydi, lekin tinch.
 */
function ActivityFeed() {
  const items = content.social.liveActivity.slice(0, 4)

  return (
    <div className="overflow-hidden rounded-[var(--radius)] border border-border bg-surface-card shadow-soft">
      <div className="flex items-center gap-3 border-b border-border px-5 py-3">
        <span aria-hidden className="live-dot h-2 w-2 rounded-full bg-green-mid" />
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
          Hozir hamjamiyatda
        </span>
        <span className="ml-auto text-[12px] text-ink-soft">
          {items.length}+ ta foydalanuvchi onlayn
        </span>
      </div>
      <ul className="divide-y divide-border">
        {items.map((item, idx) => (
          <li key={idx} className="flex items-center gap-3 px-5 py-3">
            <Avatar size="sm" name={item.user} aura={item.aura} />
            <div className="flex-1 min-w-0">
              <p className="text-[14px] text-ink">
                <span className="font-medium">{item.user}</span>{' '}
                <span className="text-ink-muted">{item.action}</span>
              </p>
            </div>
            <span className="font-mono text-[11px] text-ink-soft shrink-0">{item.time}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
