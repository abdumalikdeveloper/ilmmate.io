'use client'

import { useState } from 'react'
import {
  Button,
  Input,
  Textarea,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  Badge,
  Tag,
  Avatar,
  AuraRing,
  NurCounter,
  SunriseProgress,
  Skeleton,
  SkeletonParagraph,
  RateLimitBanner,
  SunriseIcon,
  AuraIcon,
  SparkIcon,
  PathIcon,
  ConstellationIcon,
  CardIcon,
  BookIcon,
  TelegramIcon,
  GoogleIcon,
  AURA_OPTIONS,
  AURA_LABELS_UZ,
  type Aura,
  // Phase 3
  Label,
  Checkbox,
  RadioGroup,
  RadioItem,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  Toaster,
  toast,
  Stepper,
  OptionCard,
  PasswordStrength,
} from '@ilmmate/ui'

/**
 * `/app/_design` — internal design system showcase.
 *
 * Lists every component in `@ilmmate/ui` with all variants so the team can
 * eyeball spacing, colors, motion, and Uzbek typography in one place.
 *
 * This page is NOT included in production builds — see `next.config.ts`
 * for the exclusion rule. It exists only in development and on staging.
 *
 * Sections are intentionally dense — this is a working tool, not marketing.
 */

export default function DesignSystemPage() {
  const [nurValue, setNurValue] = useState(248)
  const [progressValue, setProgressValue] = useState(34)
  const [selectedAura, setSelectedAura] = useState<Aura>('it')
  const [tags, setTags] = useState<string[]>(['Matematika', 'Algoritm', 'Tarix'])
  // Phase 3 state
  const [agreed, setAgreed] = useState(false)
  const [radio, setRadio] = useState('vizual')
  const [selectVal, setSelectVal] = useState('9-sinf')
  const [stepCurrent, setStepCurrent] = useState(7)
  const [varkAnswers, setVarkAnswers] = useState<Set<string>>(new Set())
  const [password, setPassword] = useState('')

  const toggleVarkAnswer = (id: string) =>
    setVarkAnswers((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <div className="min-h-screen bg-cream text-ink">
      <div className="mx-auto max-w-6xl px-6 py-12">
        {/* Page header */}
        <header className="mb-12 pb-8 border-b border-border">
          <p className="font-mono text-[11px] uppercase tracking-widest text-ink-soft mb-3">
            packages/ui — internal showcase
          </p>
          <h1 className="font-display text-[56px] leading-none tracking-tight text-ink">
            ilmmate dizayn tizimi
          </h1>
          <p className="mt-3 text-[15px] text-ink-muted max-w-2xl leading-relaxed">
            Barcha komponentlar va ularning variantlari. O‘zgartirish kerak bo‘lsa,{' '}
            <code className="font-mono text-[13px] bg-surface px-1.5 py-0.5 rounded-sm">
              packages/ui/src/components/
            </code>{' '}
            ichidan toping.
          </p>
        </header>

        {/* Tokens */}
        <Section title="Ranglar" subtitle="CSS o'zgaruvchilari sifatida tokens.css'da yashaydi">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            <Swatch name="green-deep" varName="--color-green-deep" />
            <Swatch name="green-mid" varName="--color-green-mid" />
            <Swatch name="green-light" varName="--color-green-light" />
            <Swatch name="yellow" varName="--color-yellow" />
            <Swatch name="orange" varName="--color-orange" />
            <Swatch name="cream" varName="--color-cream" />
            <Swatch name="surface" varName="--color-surface" />
            <Swatch name="ink" varName="--color-ink" />
            <Swatch name="ink-muted" varName="--color-ink-muted" />
            <Swatch name="ink-soft" varName="--color-ink-soft" />
          </div>

          <p className="mt-6 mb-3 text-[13px] font-mono uppercase tracking-wider text-ink-soft">
            Aura — fan yo‘nalishi bo‘yicha
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {AURA_OPTIONS.map((a) => (
              <Swatch key={a} name={a} varName={`--color-aura-${a}`} />
            ))}
          </div>
        </Section>

        {/* Typography */}
        <Section title="Tipografika">
          <div className="space-y-6">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-ink-soft mb-2">
                Display — Instrument Serif
              </p>
              <p className="font-display text-[72px] leading-none">Ilm — yorug‘lik</p>
              <p className="font-display text-[40px] leading-tight mt-2">Aql yo‘li</p>
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-ink-soft mb-2">
                Body — DM Sans
              </p>
              <p className="text-[18px] leading-relaxed">
                O‘qish — bu hayotni anglashning eng kuchli vositasi. Har bir kitob ichida o‘zining
                yangi olamini olib yuradi.
              </p>
              <p className="text-sm text-ink-muted mt-2">
                Quyi matn — kichik tushuntirishlar, izohlar, va metadata uchun.
              </p>
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-ink-soft mb-2">
                Mono — JetBrains Mono
              </p>
              <p className="font-mono text-sm bg-surface px-3 py-2 rounded-sm inline-block">
                const nur = calculateLight(streak, sessions)
              </p>
            </div>
          </div>
        </Section>

        {/* Icons */}
        <Section title="Belgilar" subtitle="Faqat simvolik — odam tasviri yo‘q">
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-4">
            {[
              { Icon: SunriseIcon, name: 'Sunrise' },
              { Icon: AuraIcon, name: 'Aura' },
              { Icon: SparkIcon, name: 'Spark' },
              { Icon: PathIcon, name: 'Path' },
              { Icon: ConstellationIcon, name: 'Constellation' },
              { Icon: CardIcon, name: 'Card' },
              { Icon: BookIcon, name: 'Book' },
              { Icon: TelegramIcon, name: 'Telegram' },
              { Icon: GoogleIcon, name: 'Google' },
            ].map(({ Icon, name }) => (
              <div
                key={name}
                className="flex flex-col items-center gap-2 p-3 rounded-[var(--radius)] bg-surface-card border border-border"
              >
                <Icon size={28} className="text-ink" />
                <span className="font-mono text-[10px] text-ink-soft">{name}</span>
              </div>
            ))}
          </div>
        </Section>

        {/* Buttons */}
        <Section title="Tugmalar">
          <div className="space-y-6">
            <Row label="primary">
              <Button size="sm">Boshlash</Button>
              <Button size="md">Boshlash</Button>
              <Button size="lg">Boshlash</Button>
              <Button loading>Yuklanmoqda</Button>
              <Button disabled>O‘chirilgan</Button>
            </Row>
            <Row label="ghost">
              <Button variant="ghost" size="sm">
                Bekor qilish
              </Button>
              <Button variant="ghost">Bekor qilish</Button>
              <Button variant="ghost" leadingIcon={<TelegramIcon size={16} />}>
                Telegram orqali
              </Button>
              <Button variant="ghost" leadingIcon={<GoogleIcon size={16} />}>
                Google orqali
              </Button>
            </Row>
            <Row label="quiet & destructive">
              <Button variant="quiet">Keyinroq aniqlash</Button>
              <Button variant="destructive">Akkauntni o‘chirish</Button>
            </Row>
            <Row label="icon">
              <Button variant="icon" size="sm" aria-label="Sozlamalar">
                <SparkIcon size={16} />
              </Button>
              <Button variant="icon" aria-label="Yo‘l xaritasi">
                <PathIcon size={18} />
              </Button>
              <Button variant="icon" size="lg" aria-label="Aqliy xarita">
                <ConstellationIcon size={20} />
              </Button>
            </Row>
          </div>
        </Section>

        {/* Inputs */}
        <Section title="Forma maydonlari">
          <div className="grid md:grid-cols-2 gap-6 max-w-3xl">
            <Input label="Ism" placeholder="Alisher" required />
            <Input
              label="Email"
              type="email"
              placeholder="alisher@misol.uz"
              hint="Tasdiqlash xati yuboriladi"
            />
            <Input
              label="Parol"
              type="password"
              placeholder="Kamida 10 ta belgi"
              required
            />
            <Input
              label="Foydalanuvchi nomi"
              placeholder="@alisher"
              error="Bu nom band. Boshqa nom tanlang."
            />
            <Input
              label="Telefon"
              placeholder="+998 ..."
              optionalLabel
              leadingAdornment={
                <span className="font-mono text-[13px]">+998</span>
              }
            />
            <div className="md:col-span-2">
              <Textarea
                label="O‘zingiz haqida"
                placeholder="Bir necha gap..."
                hint="Profilingizda ko‘rinadi"
                maxLength={240}
                showCounter
                optionalLabel
              />
            </div>
          </div>
        </Section>

        {/* Cards */}
        <Section title="Kartochkalar">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            <Card>
              <CardHeader>
                <CardTitle>Bugungi jadval</CardTitle>
                <CardDescription>3 ta vazifa, 45 daqiqa</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-ink-muted">
                  Boshlanmagan vazifalar dashboard sahifasida ko‘rinadi.
                </p>
              </CardContent>
            </Card>

            <Card variant="elevated">
              <CardHeader>
                <CardTitle>Elevated kartochka</CardTitle>
                <CardDescription>Hero tile, modal, muhim panel</CardDescription>
              </CardHeader>
              <CardContent>
                <Badge tone="success" dot>
                  Yangilangan
                </Badge>
              </CardContent>
              <CardFooter>
                <span className="text-xs text-ink-soft font-mono">14 May 2026</span>
                <Button variant="ghost" size="sm">
                  Ochish
                </Button>
              </CardFooter>
            </Card>

            <Card variant="interactive" tabIndex={0}>
              <CardHeader>
                <CardTitle>Interactive</CardTitle>
                <CardDescription>Butun kartochka tugma. Hover ko‘taradi.</CardDescription>
              </CardHeader>
              <CardContent>
                <Tag onClick={() => undefined}>Matematika</Tag>
              </CardContent>
            </Card>

            <Card variant="dark-zone" padding="lg" className="md:col-span-2 lg:col-span-1">
              <CardHeader>
                <CardTitle className="text-cream">Qorong‘u hudud</CardTitle>
                <CardDescription className="text-cream/70">
                  Maxsus qiyinchilik. Yorug‘lik ko‘paytirish uchun yechiladi.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-cream/80 text-sm">
                  Yutuq: <strong className="text-yellow">+500 nur</strong>
                </p>
              </CardContent>
              <CardFooter className="border-ink-muted">
                <Badge tone="premium">Qulflangan</Badge>
                <Button variant="primary" size="sm">
                  Boshlash
                </Button>
              </CardFooter>
            </Card>
          </div>
        </Section>

        {/* Badges & Tags */}
        <Section title="Yorliqlar">
          <Row label="badges">
            <Badge>Neutral</Badge>
            <Badge tone="accent">Yangi</Badge>
            <Badge tone="success" dot>
              Faol
            </Badge>
            <Badge tone="warning" dot>
              Diqqat
            </Badge>
            <Badge tone="danger" dot>
              Xato
            </Badge>
            <Badge tone="premium">ilmmate+</Badge>
            <Badge tone="outline">Outline</Badge>
          </Row>
          <Row label="tags">
            {tags.map((t) => (
              <Tag key={t} onRemove={() => setTags((arr) => arr.filter((x) => x !== t))}>
                {t}
              </Tag>
            ))}
            <Tag onClick={() => setTags((arr) => [...arr, 'Yangi'])}>+ Qo‘shish</Tag>
            <Tag active>Tanlangan</Tag>
          </Row>
        </Section>

        {/* Avatars & Auras */}
        <Section
          title="Avatar va Aura"
          subtitle="Aura — foydalanuvchining asosiy fan yo‘nalishini bildiradi"
        >
          <div className="mb-5 flex flex-wrap gap-2">
            {AURA_OPTIONS.map((a) => (
              <Tag key={a} active={selectedAura === a} onClick={() => setSelectedAura(a)}>
                {AURA_LABELS_UZ[a]}
              </Tag>
            ))}
          </div>

          <Row label="o‘lchamlar">
            <Avatar size="xs" name="Alisher Aliyev" />
            <Avatar size="sm" name="Alisher Aliyev" />
            <Avatar size="md" name="Alisher Aliyev" />
            <Avatar size="lg" name="Alisher Aliyev" />
            <Avatar size="xl" name="Alisher Aliyev" />
          </Row>

          <Row label="aura bilan">
            <Avatar size="md" name="Alisher" aura={selectedAura} auraIntensity={0.3} />
            <Avatar size="md" name="Alisher" aura={selectedAura} auraIntensity={0.6} />
            <Avatar size="md" name="Alisher" aura={selectedAura} auraIntensity={0.9} />
            <Avatar size="md" name="Alisher" aura={selectedAura} auraIntensity={0.9} atRisk />
            <Avatar size="lg" name="Alisher" aura={selectedAura} auraIntensity={1} />
          </Row>

          <Row label="standalone AuraRing">
            <AuraRing aura={selectedAura} size={80} intensity={1} />
            <AuraRing aura={selectedAura} size={64} intensity={0.7}>
              <SparkIcon size={28} className="text-orange" />
            </AuraRing>
          </Row>
        </Section>

        {/* Nur counter */}
        <Section title="Nur hisoblagich">
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <NurCounter value={nurValue} size="sm" />
            <NurCounter value={nurValue} />
            <NurCounter value={nurValue} size="lg" />
            <NurCounter value={nurValue} showNumber={false} />
            <NurCounter value={nurValue} onClick={() => undefined} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" onClick={() => setNurValue((v) => v + 25)}>
              +25 nur
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setNurValue((v) => v + 500)}>
              +500 nur
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setNurValue((v) => v + 5000)}>
              +5000 nur
            </Button>
            <Button variant="quiet" size="sm" onClick={() => setNurValue(248)}>
              Qayta
            </Button>
          </div>
        </Section>

        {/* Sunrise progress */}
        <Section title="Sunrise Progress" subtitle="Asosiy progress komponenti">
          <div className="grid md:grid-cols-2 gap-6">
            <Card padding="lg">
              <p className="font-mono text-[11px] uppercase tracking-widest text-ink-soft mb-3">
                horizon (asosiy)
              </p>
              <SunriseProgress value={progressValue} label="Dars davom etmoqda" />
            </Card>
            <Card padding="lg">
              <p className="font-mono text-[11px] uppercase tracking-widest text-ink-soft mb-3">
                linear
              </p>
              <SunriseProgress value={progressValue} mode="linear" />
              <div className="mt-4">
                <SunriseProgress value={progressValue} mode="linear" hideValue />
              </div>
            </Card>
            <Card padding="lg" className="md:col-span-2">
              <div className="flex items-center justify-between gap-4">
                <p className="font-mono text-[11px] uppercase tracking-widest text-ink-soft">
                  minimal — kichik joylar uchun
                </p>
                <div className="flex items-center gap-4">
                  <SunriseProgress value={0} mode="minimal" />
                  <SunriseProgress value={25} mode="minimal" />
                  <SunriseProgress value={50} mode="minimal" />
                  <SunriseProgress value={75} mode="minimal" />
                  <SunriseProgress value={100} mode="minimal" />
                </div>
              </div>
            </Card>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" onClick={() => setProgressValue(0)}>
              0%
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setProgressValue(25)}>
              25%
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setProgressValue(50)}>
              50%
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setProgressValue(75)}>
              75%
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setProgressValue(100)}>
              100%
            </Button>
          </div>
        </Section>

        {/* Skeleton */}
        <Section title="Skeleton — yuklash holati">
          <div className="grid md:grid-cols-2 gap-5 max-w-3xl">
            <Card>
              <div className="flex items-center gap-3 mb-4">
                <Skeleton shape="circle" className="h-10 w-10" />
                <div className="flex-1 flex flex-col gap-2">
                  <Skeleton shape="text" className="w-32" />
                  <Skeleton shape="text" className="w-20 h-3" />
                </div>
              </div>
              <SkeletonParagraph lines={3} />
            </Card>
            <Card>
              <Skeleton shape="title" className="w-48 mb-3" />
              <SkeletonParagraph lines={4} />
              <Skeleton shape="rect" className="mt-4 h-32 w-full" />
            </Card>
          </div>
        </Section>

        {/* Rate limit banner */}
        <Section
          title="Limit xabarlari"
          subtitle="Hidden (Oy 1) va Transparent (Oy 2+) rejimlari"
        >
          <div className="space-y-4 max-w-3xl">
            <p className="font-mono text-[11px] uppercase tracking-widest text-ink-soft">
              hidden — bepul tarif yashirin
            </p>
            <RateLimitBanner
              mode="hidden"
              onSecondaryAction={() => undefined}
            />
            <p className="font-mono text-[11px] uppercase tracking-widest text-ink-soft mt-6">
              transparent — premium ishga tushgan
            </p>
            <RateLimitBanner
              mode="transparent"
              limit={5}
              onPremiumAction={() => undefined}
              onSecondaryAction={() => undefined}
            />
          </div>
        </Section>

        {/* ═════════ PHASE 3 — Auth & onboarding primitives ═════════ */}

        <div className="mt-20 mb-12 pt-8 border-t-2 border-dashed border-border-strong">
          <p className="font-mono text-[11px] uppercase tracking-widest text-orange mb-3">
            Phase 3 — auth & onboarding
          </p>
          <h2 className="font-display text-[40px] leading-tight tracking-tight text-ink">
            Yangi primitives
          </h2>
        </div>

        {/* Labels + Checkbox + Radio */}
        <Section title="Form primitives" subtitle="Label, Checkbox, RadioGroup, Select">
          <div className="grid md:grid-cols-2 gap-8 max-w-3xl">
            {/* Checkbox */}
            <div>
              <Row label="checkbox">
                <div className="flex flex-col gap-3 w-full">
                  <label className="inline-flex items-center gap-3 cursor-pointer">
                    <Checkbox
                      checked={agreed}
                      onCheckedChange={(v) => setAgreed(v === true)}
                    />
                    <span className="text-sm text-ink">Shartlarga roziman</span>
                  </label>
                  <label className="inline-flex items-center gap-3">
                    <Checkbox checked disabled />
                    <span className="text-sm text-ink-soft">Tanlangan + disabled</span>
                  </label>
                  <label className="inline-flex items-center gap-3">
                    <Checkbox checked="indeterminate" />
                    <span className="text-sm text-ink">Indeterminate (tri-state)</span>
                  </label>
                </div>
              </Row>
            </div>

            {/* RadioGroup */}
            <div>
              <Row label="radio group">
                <RadioGroup value={radio} onValueChange={setRadio} className="w-full">
                  {[
                    { id: 'vizual', label: "Vizual o'rganaman" },
                    { id: 'audio', label: 'Eshitib yodlayman' },
                    { id: 'matn', label: "O'qib esda saqlayman" },
                    { id: 'amaliy', label: 'Amaliy mashqlar orqali' },
                  ].map((opt) => (
                    <label key={opt.id} className="inline-flex items-center gap-3 cursor-pointer">
                      <RadioItem value={opt.id} id={`radio-${opt.id}`} />
                      <span className="text-sm text-ink">{opt.label}</span>
                    </label>
                  ))}
                </RadioGroup>
              </Row>
            </div>

            {/* Select */}
            <div className="md:col-span-2">
              <Row label="select">
                <div className="w-72">
                  <Label htmlFor="grade" className="mb-1.5">
                    Sinf
                  </Label>
                  <Select value={selectVal} onValueChange={setSelectVal}>
                    <SelectTrigger id="grade">
                      <SelectValue placeholder="Sinfingizni tanlang" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="6-sinf">6-sinf</SelectItem>
                      <SelectItem value="7-sinf">7-sinf</SelectItem>
                      <SelectItem value="8-sinf">8-sinf</SelectItem>
                      <SelectItem value="9-sinf">9-sinf</SelectItem>
                      <SelectItem value="10-sinf">10-sinf</SelectItem>
                      <SelectItem value="11-sinf">11-sinf</SelectItem>
                      <SelectItem value="talaba">Talaba</SelectItem>
                      <SelectItem value="boshqa">Boshqa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </Row>
            </div>
          </div>
        </Section>

        {/* Tabs */}
        <Section title="Tabs" subtitle="Pills (default) va Underline">
          <div className="space-y-6 max-w-3xl">
            <Row label="pills">
              <Tabs defaultValue="kirish">
                <TabsList>
                  <TabsTrigger value="kirish">Kirish</TabsTrigger>
                  <TabsTrigger value="ro'yxat">Ro'yxatdan o'tish</TabsTrigger>
                </TabsList>
                <TabsContent value="kirish">
                  <p className="text-sm text-ink-muted">Mavjud hisobga kirish formasi.</p>
                </TabsContent>
                <TabsContent value="ro'yxat">
                  <p className="text-sm text-ink-muted">Yangi hisob yaratish formasi.</p>
                </TabsContent>
              </Tabs>
            </Row>
            <Row label="underline">
              <Tabs defaultValue="profile">
                <TabsList variant="underline">
                  <TabsTrigger value="profile">Profil</TabsTrigger>
                  <TabsTrigger value="settings">Sozlamalar</TabsTrigger>
                  <TabsTrigger value="billing">To'lov</TabsTrigger>
                </TabsList>
                <TabsContent value="profile">
                  <p className="text-sm text-ink-muted">Profil ma'lumotlari.</p>
                </TabsContent>
                <TabsContent value="settings">
                  <p className="text-sm text-ink-muted">Sozlamalar paneli.</p>
                </TabsContent>
                <TabsContent value="billing">
                  <p className="text-sm text-ink-muted">To'lov tarixi.</p>
                </TabsContent>
              </Tabs>
            </Row>
          </div>
        </Section>

        {/* Dialog + Toast */}
        <Section title="Dialog va Toast">
          <Row label="dialog (3 ta o'lcham)">
            {(['sm', 'md', 'lg'] as const).map((size) => (
              <Dialog key={size}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="sm">
                    Modal ({size})
                  </Button>
                </DialogTrigger>
                <DialogContent size={size}>
                  <DialogHeader>
                    <DialogTitle>Tasdiqlash kerak</DialogTitle>
                    <DialogDescription>
                      Bu amalni qaytarib bo'lmaydi. Davom etasizmi?
                    </DialogDescription>
                  </DialogHeader>
                  <p className="text-sm text-ink-muted">
                    Modal ichidagi har qanday kontent shu yerga joylashadi. Asosiy tekst,
                    formalar, jadval — hammasi mumkin.
                  </p>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button variant="ghost" size="sm">
                        Bekor qilish
                      </Button>
                    </DialogClose>
                    <DialogClose asChild>
                      <Button size="sm">Tasdiqlash</Button>
                    </DialogClose>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            ))}
          </Row>

          <Row label="toast">
            <Button variant="ghost" size="sm" onClick={() => toast.success('Saqlandi!')}>
              Success
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toast.error('Xatolik yuz berdi')}
            >
              Error
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toast.warning('Diqqat: limit yaqin')}
            >
              Warning
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                toast('Yangi xabar', {
                  description: 'Telegram orqali javob keldi.',
                  action: { label: "Ko'rish", onClick: () => undefined },
                })
              }
            >
              With action
            </Button>
          </Row>
        </Section>

        {/* Stepper */}
        <Section title="Stepper" subtitle="VARK va boshqa multi-step flow'lar uchun">
          <div className="space-y-6 max-w-2xl">
            <Row label="dots (kichik)">
              <div className="w-full">
                <Stepper current={stepCurrent} total={5} mode="dots" />
              </div>
            </Row>
            <Row label="bar (katta)">
              <div className="w-full">
                <Stepper current={stepCurrent} total={20} mode="bar" />
              </div>
            </Row>
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" size="sm" onClick={() => setStepCurrent(1)}>
                1
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setStepCurrent(7)}>
                7
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setStepCurrent(15)}>
                15
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setStepCurrent(20)}>
                20
              </Button>
            </div>
          </div>
        </Section>

        {/* OptionCard — VARK style */}
        <Section
          title="OptionCard"
          subtitle="VARK savollarida ko'p tanlovli javoblar uchun"
        >
          <div className="max-w-2xl">
            <p className="mb-4 font-mono text-[11px] uppercase tracking-widest text-ink-soft">
              Savol: Yangi joyga borishni qanday rejalashtirasiz?
            </p>
            <p className="mb-4 text-[13px] italic text-ink-muted">
              Bir nechta javobni tanlashingiz mumkin
            </p>
            <div className="flex flex-col gap-3">
              {[
                { id: 'V', text: 'Xaritani o\'rganaman, ko\'cha rasmlariga qarayman' },
                { id: 'A', text: 'Kimdan so\'rab, og\'zaki yo\'l-yo\'riq olaman' },
                { id: 'R', text: 'Yo\'nalish bo\'yicha yozma ko\'rsatma o\'qiyman' },
                { id: 'K', text: 'Bir marotaba o\'zim borib, yo\'lni eslab qolaman' },
              ].map((opt) => (
                <OptionCard
                  key={opt.id}
                  letter={opt.id}
                  selected={varkAnswers.has(opt.id)}
                  onClick={() => toggleVarkAnswer(opt.id)}
                >
                  {opt.text}
                </OptionCard>
              ))}
            </div>
            <p className="mt-3 text-[12px] font-mono text-ink-soft">
              Tanlangan: {varkAnswers.size === 0 ? '—' : Array.from(varkAnswers).join(', ')}
            </p>
          </div>
        </Section>

        {/* PasswordStrength */}
        <Section title="Parol kuchi" subtitle="Input bilan birga ishlatish uchun">
          <div className="max-w-md">
            <Input
              label="Parol"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Kamida 8 ta belgi"
            />
            <div className="mt-3">
              <PasswordStrength password={password} />
            </div>
          </div>
        </Section>

        <footer className="mt-16 pt-8 border-t border-border">
          <p className="font-mono text-[11px] text-ink-soft">
            ilmmate dizayn tizimi v0.2 — packages/ui (Phase 3 qoʻshildi)
          </p>
        </footer>
      </div>
      {/* Toaster mount — required for `toast()` calls to render */}
      <Toaster />
    </div>
  )
}

// ─── Local helpers (page-scoped) ─────────────────────

function Section({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <section className="mb-16">
      <div className="mb-6">
        <h2 className="font-display text-[32px] leading-tight tracking-tight text-ink">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>
        ) : null}
      </div>
      {children}
    </section>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-5">
      <p className="font-mono text-[11px] uppercase tracking-widest text-ink-soft mb-2">
        {label}
      </p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  )
}

function Swatch({ name, varName }: { name: string; varName: string }) {
  return (
    <div className="flex flex-col rounded-[var(--radius)] overflow-hidden border border-border bg-surface-card">
      <div className="h-16" style={{ background: `var(${varName})` }} />
      <div className="px-3 py-2">
        <p className="text-[13px] text-ink">{name}</p>
        <p className="font-mono text-[10px] text-ink-soft">{varName}</p>
      </div>
    </div>
  )
}
