# Phase 3 Block C — Auth & onboarding pages

**Status:** Complete. **Phase 3 fully shipped.**

---

## What's new

`apps/app` endi to'liq auth + onboarding flow'ga ega. 12 ta yangi fayl:

### Auth (3 sahifa)
- `app/(auth)/layout.tsx` — atmospheric AuthPage wrapper
- `app/(auth)/signup/page.tsx` — username + email + password, real-time username availability check, password strength bar
- `app/(auth)/login/page.tsx` — email + password, `?next=` redirect support
- `app/(auth)/forgot-password/page.tsx` — tiklash, email enumeration'dan himoya

### Onboarding (4 sahifa)
- `app/(onboarding)/layout.tsx` — yumshoq gradient fon
- `app/(onboarding)/welcome/page.tsx` — kirish, "Boshlash" yoki "O'tkazib yuborish"
- `app/(onboarding)/vark/page.tsx` — 20 savol, bittadan, Stepper bar bilan, multi-select OptionCard'lar
- `app/(onboarding)/result/page.tsx` — V/A/R/K natijalari, dominant uslub, animatsion bar'lar
- `app/(onboarding)/subject/page.tsx` — 6 ta yo'nalishdan birini tanlash (aura)

### Authenticated app shell
- `app/(app)/layout.tsx` — sessiya tekshiruvi + AppHeader
- `app/(app)/dashboard/page.tsx` — Phase 3 stub (profil ma'lumotlari ko'rsatiladi)
- `components/app-header.tsx` — top bar (logo + avatar + chiqish)

### Infrastructure
- `middleware.ts` — sessiya cookie tekshiruvi, route gating
- `app/page.tsx` — root redirect (server-side, no flash)
- `lib/validations.ts` — Zod schemas (signup, login, forgot)

---

## Flow diagram

```
Unauthenticated user
  ├─ /              → /signup (server redirect)
  ├─ /dashboard     → /signup (middleware)
  ├─ /onboarding/*  → /signup (middleware)
  ├─ /signup        → form → Better-Auth signup → /onboarding/welcome
  ├─ /login         → form → Better-Auth signin → /dashboard (or ?next=)
  └─ /forgot-password → email link

Authenticated user (after signup)
  ├─ /                          → /dashboard
  ├─ /signup, /login, /forgot   → /dashboard (middleware bounce)
  ├─ /onboarding/welcome        → welcome screen
  │   ├─ "Boshlash"             → /onboarding/vark
  │   └─ "O'tkazib yuborish"    → /onboarding/subject
  ├─ /onboarding/vark           → 20 savol → submitAttempt → /onboarding/result
  ├─ /onboarding/result         → ko'rinish → /onboarding/subject
  ├─ /onboarding/subject        → aura tanlash → completeOnboarding → /dashboard
  └─ /dashboard                 → profile stub
```

---

## Manual test plan

Block C'ni sinash 5-10 daqiqa oladi:

1. **Setup** (oldingi block'dan o'zgarmagan):
   ```bash
   docker-compose up -d
   cp .env.example .env.local
   # BETTER_AUTH_SECRET'ni o'rnating
   pnpm install
   pnpm --filter @ilmmate/db db:push
   pnpm --filter @ilmmate/db db:seed
   pnpm dev --filter @ilmmate/app
   ```

2. **Signup flow:**
   - `localhost:3001` ochish → `/signup`'ga redirect bo'lishi kerak
   - Bo'sh formani submit qilib ko'ring → har maydonda Uzbek validation message
   - Username yozing → 30s'da availability javob keladi
   - To'liq formani to'ldiring → submit → `/onboarding/welcome`'ga o'tishi kerak

3. **VARK flow:**
   - "Boshlash" → savol #1 ko'rsatiladi
   - Hech narsa tanlamasdan "Davom etish" — tugma disabled
   - 1-2 option tanlang → tugma aktiv → keyingi savol
   - 20-savolgacha boring → "Yakunlash" → result sahifasi
   - Bar'lar yorqin V/A/R/K ballarini ko'rsatadi, dominant uslub italikda

4. **Subject:**
   - 6 ta aura kartochka → bittasini tanlang → "Tugatish"
   - `/dashboard`'ga o'tadi
   - Dashboard'da: avatar aura'si tanlangan rangda, username ko'rinadi, VARK uslubi ko'rinadi

5. **Logout/login:**
   - "Chiqish" → `/login`
   - Eski credentials bilan kiring → to'g'ridan to'g'ri dashboard'ga (onboarding qaytarmaydi)

6. **Skip path:**
   - Yangi hisob yarating
   - Welcome'da "O'tkazib yuborish" → to'g'ridan to'g'ri subject sahifasiga
   - Subject'da ham "O'tkazib yuborish" → dashboard (`primarySubject` null bo'ladi)
   - Dashboard'da "O'rganish uslubini aniqlash" tugmasi bor (VARK qaytib o'tish uchun)

---

## Files modified/added

**New (12):**
- `apps/app/middleware.ts`
- `apps/app/lib/validations.ts`
- `apps/app/components/app-header.tsx`
- `apps/app/app/(auth)/layout.tsx`
- `apps/app/app/(auth)/signup/page.tsx`
- `apps/app/app/(auth)/login/page.tsx`
- `apps/app/app/(auth)/forgot-password/page.tsx`
- `apps/app/app/(onboarding)/layout.tsx`
- `apps/app/app/(onboarding)/welcome/page.tsx`
- `apps/app/app/(onboarding)/vark/page.tsx`
- `apps/app/app/(onboarding)/result/page.tsx`
- `apps/app/app/(onboarding)/subject/page.tsx`
- `apps/app/app/(app)/layout.tsx`
- `apps/app/app/(app)/dashboard/page.tsx`

**Modified:**
- `apps/app/app/page.tsx` — server redirect logic

---

## Known limitations (intentional)

1. **Reset password sahifasi yo'q.** Better-Auth `/reset-password` route'ini darhol qabul qiladi, lekin frontend form'i Phase 6'gacha kechiktiriladi (Resend integration bilan birga).
2. **OAuth tugmalari yo'q.** Google + Telegram — Phase 6+.
3. **Loading skeletons yo'q.** Page-level loading — Phase 4 polish.
4. **Mobile keyboard tweaks yo'q.** `inputMode`, `autocapitalize` Phase 4 polish.
5. **Error boundary yo'q.** Phase 4'da global error UI qo'shiladi.
6. **Welcome animation yo'q.** Faqat statik content. Bachkana qilmaslik uchun ataylab.

---

## Phase 3 yakunlanish holati

✅ Block A — UI primitives (12 komponent)
✅ Block B — Backend infrastructure (4 paket)
✅ Block C — Auth + onboarding pages (12 sahifa)

**Phase 3 = DONE.** Foydalanuvchi ro'yxatdan o'tishi, VARK testdan o'tishi, aura tanlashi va dashboard'ga kirishi mumkin.

---

## Keyingi qadam — Phase 4

Phase 4 dashboard'ni real qiladi:
- Header'da NurCounter (jonli), streak indicator
- Today's queue (bugungi flashcards)
- Recent documents grid
- Quick actions (upload, generate, study)
- Boshqa navigation: sidebar yoki tab nav
- Settings sahifasi (profil edit, aura o'zgartirish, parol)

Plus Phase 4'da:
- Upload UI (drag-drop, R2 presigned URLs)
- Document listing sahifasi
- Search (instant client-side, vector keyinroq)

Block C'ni sinab ko'ring va to'liq end-to-end flow ishlashini tasdiqlang. Tasdiqlangach Phase 4 boshlanadi.
