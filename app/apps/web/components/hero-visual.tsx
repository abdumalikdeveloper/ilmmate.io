import {
  AuraRing,
  Avatar,
  Badge,
  Card,
  CardIcon,
  ConstellationIcon,
  NurCounter,
  PathIcon,
  SunriseProgress,
} from '@ilmmate/ui'

/**
 * HeroVisual — floating dashboard mockup.
 *
 * Brauzer ramkasi yoki telefon mockup'i o'rniga — ramkasi yumshoq, soyalar bilan
 * "fazoda turuvchi" dashboard kompoziseyasi. @ilmmate/ui'dan haqiqiy komponentlar
 * ishlatiladi (NurCounter, SunriseProgress, AuraRing) — bu kelajakda almashtirishni
 * osonlashtiradi va saytdagi dizayn = mahsulotdagi dizayn ekanini ko'rsatadi.
 *
 * Statik — animatsiya yo'q. Faqat hover'da kichik elevation effect.
 * Mobil'da: o'lcham kichrayadi, lekin xuddi shu kompozitsiya.
 */
export function HeroVisual() {
  return (
    <div className="relative w-full max-w-[560px]">
      {/* Atmospheric glow behind */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-8"
        style={{
          background:
            'radial-gradient(ellipse 70% 60% at 50% 50%, rgba(255, 239, 145, 0.20) 0%, transparent 65%)',
        }}
      />

      {/* Main dashboard card — frameless window */}
      <div className="relative rounded-[24px] border border-border bg-surface-card shadow-[0_24px_60px_rgba(26,26,15,0.10),0_2px_8px_rgba(26,26,15,0.04)] transition-shadow duration-500 hover:shadow-[0_32px_80px_rgba(26,26,15,0.14),0_2px_8px_rgba(26,26,15,0.04)]">
        {/* Top bar — like an app topbar */}
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Avatar size="sm" aura="math" name="Alisher Karimov" auraIntensity={0.85} />
            <div>
              <p className="text-[12px] text-ink-soft leading-none">Xush kelibsiz</p>
              <p className="mt-1 text-[13px] font-medium text-ink leading-none">Alisher</p>
            </div>
          </div>
          <NurCounter value={1284} size="sm" />
        </div>

        {/* Body */}
        <div className="flex flex-col gap-4 p-5">
          {/* Today's progress — hero element */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
                Bugungi maqsad
              </p>
              <Badge tone="accent" size="sm">
                3 / 5
              </Badge>
            </div>
            <SunriseProgress value={60} mode="horizon" height={88} hideValue label="Davom etmoqda" />
          </div>

          {/* Two-up cards row */}
          <div className="grid grid-cols-2 gap-3">
            <MiniStatCard
              icon={<CardIcon size={18} />}
              label="Flashkarta"
              value="42"
              sub="bugun takror"
              accent="var(--color-aura-econ)"
            />
            <MiniStatCard
              icon={<PathIcon size={18} />}
              label="Yo'l xaritasi"
              value="3"
              sub="qadam qoldi"
              accent="var(--color-aura-it)"
            />
          </div>

          {/* Weekly streak block */}
          <Card padding="sm" variant="flat" className="border-border bg-cream">
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-[12px] font-medium text-ink">Haftalik ketma-ketlik</p>
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-green-mid">
                7 kun
              </span>
            </div>
            {/* Bar chart — 7 days */}
            <div className="flex items-end gap-1.5 h-12">
              {[20, 28, 22, 38, 32, 44, 36].map((h, i) => (
                <span
                  key={i}
                  className="flex-1 rounded-t-[3px]"
                  style={{
                    height: `${h}px`,
                    background:
                      i === 5
                        ? 'var(--color-orange)'
                        : i === 6
                          ? 'var(--color-green-mid)'
                          : 'var(--color-green-light)',
                    opacity: i === 6 ? 1 : 0.7,
                  }}
                />
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Floating peripheral card — top right */}
      <div
        className="absolute -right-4 top-20 hidden sm:block"
        style={{ filter: 'drop-shadow(0 12px 24px rgba(26,26,15,0.08))' }}
      >
        <div className="flex items-center gap-2.5 rounded-[var(--radius)] border border-border bg-surface-card px-3.5 py-2.5">
          <span
            aria-hidden
            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-green-light/30 text-green-mid"
          >
            <ConstellationIcon size={14} />
          </span>
          <div className="text-left">
            <p className="text-[12px] font-medium text-ink leading-none">Aqliy xarita tayyor</p>
            <p className="mt-1 text-[10px] text-ink-soft leading-none">Biologiya · 4-bob</p>
          </div>
        </div>
      </div>

      {/* Floating peripheral card — bottom left */}
      <div
        className="absolute -left-5 -bottom-3 hidden sm:block"
        style={{ filter: 'drop-shadow(0 12px 24px rgba(26,26,15,0.08))' }}
      >
        <div className="flex items-center gap-2.5 rounded-[var(--radius)] border border-orange/30 bg-yellow px-3.5 py-2.5">
          <AuraRing aura="hum" size={28} intensity={0.9} animated={false} />
          <div className="text-left">
            <p className="text-[12px] font-medium text-ink leading-none">Yangi nishon!</p>
            <p className="mt-1 font-mono text-[10px] text-[#7A5500] leading-none">7 kunlik mashq</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Sub-component ─────────────────────────────────────────

function MiniStatCard({
  icon,
  label,
  value,
  sub,
  accent,
}: {
  icon: React.ReactNode
  label: string
  value: string
  sub: string
  accent: string
}) {
  return (
    <div className="rounded-[var(--radius-sm)] border border-border bg-cream p-3">
      <div className="mb-2 flex items-center justify-between">
        <span
          aria-hidden
          className="inline-flex h-6 w-6 items-center justify-center rounded-[6px]"
          style={{
            backgroundColor: `color-mix(in srgb, ${accent} 14%, transparent)`,
            color: accent,
          }}
        >
          {icon}
        </span>
        <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-ink-soft">
          {label}
        </span>
      </div>
      <p className="font-display text-[24px] leading-none text-ink">{value}</p>
      <p className="mt-1 text-[11px] text-ink-soft">{sub}</p>
    </div>
  )
}
