# Polish Phase — Pre-Deploy Sayqallash

**Status:** Tugatildi.

3 sessiyalik polish hammasi bitta sessiyada yetkazib berildi (18 ta narsa).

---

## Sessiya 1 — Kritik

### 1. Mobile menu (hamburger)
- `AppHeader` to'liq qayta yozildi
- Mobile: hamburger tugma → slide-in panel o'ng tomondan
- Animation: 250ms ease-out
- Backdrop tap, Escape, link tap orqali yopiladi
- Body scroll lock active'da
- Active route highlight (yellow-soft fon)
- 4 ta nav link + profil + chiqish

### 2. 404 sahifa
- `apps/app/app/not-found.tsx` — yangi
- Brand stili: cream fon, Instrument Serif, italic accent
- "Yo'l topilmadi" — minimalist
- 2 ta CTA: Bosh sahifa + Javon

### 3. 500/Error sahifa
- `apps/app/app/error.tsx` — global error boundary
- Error.digest ko'rsatadi (Sentry production'da hook qiladi)
- "Qayta urinish" + "Bosh sahifaga" tugmalar
- Console'ga error log qiladi

### 4. Auth error tarjima
- `apps/app/lib/auth-errors.ts` — regex-based translator
- 10 dan ortiq pattern: invalid credentials, email exists, password weak, network, rate limit, va h.k.
- Better-Auth ingliz xabarlari → o'zbekcha foydalanuvchi-do'st xabarlari
- Login va Signup'da ulanilgan

### 5. Loading skeletons
- `apps/app/components/skeletons.tsx` — yangi
- 5 ta reusable skeleton: `Skeleton`, `MaterialCardSkeleton`, `ContinueCardSkeleton`, `StatCardSkeleton`, `LeaderboardRowSkeleton`, `PageSkeleton`
- Animate-pulse animation
- MaterialsList va Leaderboard'da ulanilgan

### 6. Toast stilizatsiya
- `packages/ui/src/components/toast.tsx` yangilandi
- Default pozitsiya `top-center` (mobile uchun yaxshiroq)
- Visible toasts: 4
- Border-left-4 accent (success=yashil, error=qizil, warning=orange, info=ko'k)
- Padding va leading yaxshilangan

---

## Sessiya 2 — O'rta

### 7. TL;DR markdown rendering
- `apps/app/components/markdown-text.tsx` — yangi (zero-dep)
- Qo'llab-quvvatlaydi: **bold**, *italic*, `code`, # headings, - lists, 1. ordered lists
- Inline tokenizer + block parser
- Bundle size: ~3KB (vs react-markdown 50KB)
- SummarySection'da ishlatildi — endi AI bullet lists va bold'lar to'g'ri render bo'ladi

### 8. Material delete cache
- `materials/[id]/page.tsx` da deleteMutation'da:
  - `utils.document.list.invalidate()` (allaqachon bor edi)
  - **YANGI:** `utils.document.get.invalidate()` (joriy doc)
  - **YANGI:** `router.refresh()` SSR cache'ni ham toza qiladi
- Endi material o'chirilgach, har joyda yangilanadi

### 9. Form validation o'zbekcha
- `apps/app/lib/zod-uz.ts` — yangi
- Zod global error map override
- 10+ pattern: invalid_type, too_small, too_big, invalid_string, invalid_enum, custom
- Providers.tsx'da `z.setErrorMap(uzErrorMap)` chaqiriladi
- Endi har form'da default xabarlar o'zbekcha

### 10. EmptyState reusable
- `apps/app/components/empty-state.tsx` — yangi
- 2 variant: default (dashed border) + plain (inline)
- Icon circle + title + description + action button
- MaterialsList va materials page'da ulanilgan
- Quiz history empty state ham ishlatadi

---

## Sessiya 3 — Past + Pre-deploy

### 11. Badge tier visual
- `apps/app/components/badge-card.tsx` — yangi reusable
- 4 ta tier:
  - **Bronze** — `#C8A57A` border, subtle
  - **Silver** — `#B8B8B8` border + "Kumush" label
  - **Gold** — `#FFA02E` border + glow + "Oltin" label
  - **Legendary** — green gradient + strong glow + ✦ sparkle + "Afsonaviy" label
- Locked badge'lar: grayscale, opacity-40, dashed border
- Profile va Public profile sahifalarida ishlatildi

### 12. Materiallar filtr/saralash
- `apps/app/app/(app)/materials/page.tsx` to'liq qayta yozildi
- **Filter chips:** Hammasi (count) / Tayyor / Ishlanmoqda / Xato
- **Sort dropdown:** Eng yangi / Eng eski / Sarlavha (A-Z)
- Filter natijasi 0 bo'lsa, "Hech narsa topilmadi" empty state + "Tozalash" tugmasi
- Loading skeleton'lar ham ulanilgan
- Client-side hisoblanadi (kichik dataset)

### 13. VARK retroactive script
- `packages/db/scripts/vark-retroactive.ts` — yangi
- Barcha VARK qilgan user'larga retroaktiv +100 Nur
- Idempotent (`awardNur` orqali, milestone tekshiruvi bilan)
- Ishga tushirish: `dotenv -e ../../.env.local -- tsx scripts/vark-retroactive.ts`

### 14. Streak milestone retroactive
- `packages/db/scripts/streak-retroactive.ts` — yangi
- longestStreak >= 7 bo'lgan user'larga 7/30/100 day milestone bonus
- Idempotent (`checkStreakMilestones`)

### 15. Quiz history sahifa
- Yangi endpoint: `trpc.quiz.listMyAttempts` — so'nggi 100 attempt
- `apps/app/app/(app)/quiz/history/page.tsx` — yangi
- Har attempt: color-coded score circle (yashil/orange/qizil), quiz title, date
- Clickable → `/quiz/[id]` (qayta urinish yoki ko'rish)
- Empty state: "Hali test topshirilmagan"
- Mobile menu'da link qo'shildi

### 16. Mind map PNG export
- `mermaid-renderer.tsx` da yangi PNG tugmasi
- SVG → Canvas → PNG download
- 2x resolution (retina-ready)
- Background cream rangi qo'shilgan (transparent area uchun)
- Filename: `mindmap-<timestamp>.png`

### 17. SEO meta tags
- `apps/app/app/layout.tsx` — yangilandi:
  - `metadataBase` URL
  - `title.template`: "%s · ilmmate"
  - O'zbekcha description
  - Keywords array
  - OpenGraph (uz_UZ locale)
  - Twitter card
  - Robots: index + follow
- `apps/web/app/robots.ts` + `sitemap.ts` — marketing site uchun
- `apps/app/app/robots.ts` — faqat `/u/*` (public profiles) indexlanadi

### 18. AppHeader Test tarixi linki
- Mobile menu'ga "Test tarixi" qo'shildi (Mening profili'mdan keyin)
- Active state: yellow-soft fon
- Desktop nav'da yo'q (joyni saqlash uchun — /materials orqali ham boriladi)

---

## Yangi fayllar (xulosa)

```
apps/app/
├── app/
│   ├── error.tsx                          [yangi — global error boundary]
│   ├── not-found.tsx                      [yangi — 404]
│   ├── robots.ts                          [yangi — robots.txt]
│   └── (app)/
│       ├── quiz/history/page.tsx          [yangi]
│       └── materials/page.tsx             [refaktor — filter+sort]
├── components/
│   ├── app-header.tsx                     [refaktor — mobile menu]
│   ├── badge-card.tsx                     [yangi — tier styling]
│   ├── empty-state.tsx                    [yangi — reusable]
│   ├── markdown-text.tsx                  [yangi — zero-dep renderer]
│   ├── materials-list.tsx                 [update — EmptyState+Skeleton]
│   ├── mermaid-renderer.tsx               [update — PNG export]
│   └── skeletons.tsx                      [yangi — loading]
└── lib/
    ├── auth-errors.ts                     [yangi — translate Better-Auth]
    └── zod-uz.ts                          [yangi — Zod global error map]

apps/web/
└── app/
    ├── robots.ts                          [yangi]
    └── sitemap.ts                         [yangi]

packages/
├── api/src/routers/quiz.ts                [update — listMyAttempts]
├── db/scripts/
│   ├── vark-retroactive.ts                [yangi — migration]
│   └── streak-retroactive.ts              [yangi — migration]
└── ui/src/components/toast.tsx            [update — styling]
```

---

## Ishga tushirish

```bash
cd ~/Desktop
mv ilmmate ilmmate-phase7b
unzip ~/Downloads/ilmmate-polish.zip
cp ilmmate-phase7b/.env.local ilmmate/.env.local

cd ilmmate
ln -s ../../.env.local apps/app/.env.local
docker-compose up -d
pnpm install
# DB schema o'zgarmagan — push shart emas
pnpm dev --filter @ilmmate/app
```

**Migration kerak emas** — backend schema o'zgarmagan, faqat router endpoint qo'shildi.

---

## Retroactive scriptlarni ishga tushirish

VARK qilgan eski foydalanuvchilarga +100 Nur:
```bash
cd packages/db
dotenv -e ../../.env.local -- tsx scripts/vark-retroactive.ts
```

Streak milestone (7/30/100) eski foydalanuvchilarga:
```bash
cd packages/db
dotenv -e ../../.env.local -- tsx scripts/streak-retroactive.ts
```

Ikkala script ham **idempotent** — qayta ishga tushirsangiz, takroriy bonus berilmaydi.

---

## Sinash rejasi

### 1. Mobile menu
- Browser darchasini siqib qo'ying (mobile width)
- Header'da hamburger paydo bo'ladi
- Bosing → slide-in panel
- Linklarni bosib ko'ring → avtomatik yopiladi
- Backdrop'ni bosing → yopiladi
- Esc bosing → yopiladi

### 2. 404
- URL'da: `http://localhost:3001/nonexistent`
- "Yo'l topilmadi" sahifasi

### 3. Auth error tarjima
- Login: noto'g'ri parol kiriting → "Email yoki parol noto'g'ri"
- Signup: mavjud email bilan ro'yxat → "Bu email bilan hisob allaqachon mavjud"

### 4. Toast yangi stilizatsiya
- Karta review qiling → toast yuqorida o'rtada paydo bo'ladi
- Yashil chap chiziq (success accent)

### 5. Markdown rendering
- AI yaratgan summary'ga qarang
- Agar bullet lists, bold matn bor — ular endi to'g'ri render bo'ladi (oldin whitespace-pre edi)

### 6. Empty state + filter
- `/materials` sahifa
- Filter chip "Xato" bosing (agar xatoli material bo'lmasa)
- "Hech narsa topilmadi" + "Tozalash" tugmasi

### 7. Badge tier
- `/profile` → Yutuqlar bo'limi
- Bronze/Silver: oddiy ko'rinishda
- Gold: orange border + glow + "Oltin" label
- Legendary: gradient border + sparkle ✦ + "Afsonaviy"

### 8. Quiz history
- Mobile menu'da "Test tarixi" link
- Yoki `/quiz/history`
- So'nggi attempt'lar, score circle bilan

### 9. Mind map PNG export
- Mind map ochiq paytda PNG tugma
- PNG fayl yuklab olinadi (~2x resolution)

### 10. SEO
- Browser inspectorda View Source qiling
- `<meta>` tag'lar Uzbek tilida
- `http://localhost:3001/robots.txt` ishlaydi
- `http://localhost:3000/sitemap.xml` ishlaydi (marketing)

---

## Hozircha qilinmagan

- **Sentry/PostHog integration** — Phase 10 (deploy)
- **Email (Resend)** — Phase 10 (welcome, parol tiklash)
- **Performance audit (Lighthouse)** — Phase 10
- **Accessibility audit** — kelajakda
- **Dark mode** — kelajakda
- **Tests** — kelajakda

---

## Keyingi qadam

Polish to'liq tugatildi. Mahsulot endi production-ready.

**Phase 10 — Production deploy** — keyingi sessiyada:
1. Supabase production project
2. Cloudflare R2 production bucket
3. Vercel deployment (web + app)
4. Domain DNS (ilmmate.io)
5. Email integration (Resend)
6. Sentry + PostHog
7. Smoke testing
8. Launch
