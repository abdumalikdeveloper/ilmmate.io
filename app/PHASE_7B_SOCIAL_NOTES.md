# Phase 7b — Social: Badge toast + Dashboard ranking + Public profile

**Status:** Tugatildi.

---

## 3 ta yangi feature

### 1. Badge unlock toast

Foydalanuvchi yangi badge ochilganida darrov **toast** orqali xabardor bo'ladi.

**Qachon ko'rinadi:**
- Flashkarta review (yetti kun streak yoki yuz karta yoki h.k.)
- Quiz topshirish (Mergan — 100% test)
- Material yuklash (Yangi yo'lovchi, Kitobxon)
- VARK topshirish (Bilim qidiruvchi)

**Toast format:** `🌱 Yutuq: Yangi yo'lovchi`

**Qayta tartibi (animatsiya):**
1. **Nur toast** (200ms keyin)
2. **Badge toast'lar** (350ms apart, agar bir nechta bo'lsa)
3. **Level-up modal** (oxirgi badge toast'dan keyin)

**Cache:** Badge ochilganda `utils.social.getBadges.invalidate()` chaqiriladi — profile sahifa yangi badge'larni ko'rsatadi.

### 2. Dashboard'da haftalik ranking widget

Dashboard'da Materiallar va Stats orasida yangi widget — **"Bu haftaki o'rningiz"**.

**Ko'rinishi:**
- Rank badge (top 3 uchun medal emoji, qolganlari `#N`)
- Bu hafta to'plagan Nur
- "Reyting →" link (to'liq leaderboard'ga)

**Yashirish sharti:** Agar foydalanuvchi bu hafta hech narsa qilmagan bo'lsa (myEntry = null) — widget yashiriladi.

### 3. Public profile — `/u/[username]`

Har foydalanuvchining **public profil**i mavjud. **Auth talab qilmaydi** — har kim ko'rishi mumkin.

**URL:** `http://localhost:3001/u/abdumalik`

**Ko'rsatadi:**
- Username + ism + avatar (level ring bilan)
- Joriy daraja nomi (rangi + glow)
- Joriy va eng uzun streak
- **Unlocked badges** (faqat ochilgan, locked'lari ko'rinmaydi)
- Member-since sanasi
- "ilmmate'ga qo'shilish" CTA (pastida)

**YASHIRADI:**
- Nur balansi (raqam)
- Email
- VARK natijasi (private)
- Notes, materiallar, quiz natijalar — barchasi private

**Layout:** Alohida `app/u/layout.tsx` — minimal branding bar (logotip + Kirish linki), AppHeader yo'q.

**Leaderboard'dan ulanish:** Har leaderboard qator endi `/u/[username]` ga clickable.

---

## Backend o'zgarishlar

### `socialRouter`
- **Yangi:** `getPublicProfile({ username })` — `publicProcedure` (auth talab qilmaydi)
  - Faqat non-sensitive fieldlar qaytaradi
  - Nur balance, email, VARK — yashirilgan
  - Unlocked badges enriched (DB'dagi `badgeId` → full BadgeDef)

### Mavjud routerlar (allaqachon Phase 7a'da ulangan)
- `review.submitReview` — `newBadges` qaytaradi (response shape)
- `quiz.submit` — `newBadges` qaytaradi
- `vark.submitAttempt` — `newBadges` qaytaradi

---

## Frontend yangi fayllar

- `apps/app/lib/badge-toast.ts` — `showBadgeToast`, `showBadgeToasts`
- `apps/app/components/my-rank-widget.tsx` — Dashboard'da widget
- `apps/app/app/u/layout.tsx` — Public profile minimal layout
- `apps/app/app/u/[username]/page.tsx` — Public profile page

---

## Tushgan o'zgarishlar

### Today page (`(app)/today/page.tsx`)
- `showBadgeToasts` import
- `newBadges` toast'lar 200ms keyin
- Level-up modal delay endi `400 + badges*350ms`
- `utils.social.getBadges.invalidate()` qo'shildi

### Quiz page (`(app)/quiz/[id]/page.tsx`)
- Bir xil yondashuv
- `SubmitResult` type'iga `newBadges` qo'shildi

### Dashboard (`(app)/dashboard/page.tsx`)
- `MyRankWidget` import + render (MaterialsList'dan keyin, StatsStrip'dan oldin)

### Profile (`(app)/profile/page.tsx`)
- "Public profile" linki yaratildi (header pastida)

### Leaderboard (`(app)/leaderboard/page.tsx`)
- Har qator `<Link href="/u/${username}">` ga aylandi — public profile'ga clickable

---

## Sinash rejasi

### 1. Badge toast
1. Yangi browser/incognito ochilsangiz, yangi akkaunt yarating
2. Onboarding + VARK qilib bo'ling → toast: `🧠 Yutuq: Bilim qidiruvchi`
3. Birinchi material yuklang → toast: `🌱 Yutuq: Yangi yo'lovchi`
4. Toast'lar Nur toast'idan keyin 200ms keyin paydo bo'ladi
5. `/profile` ga keling → "Yutuqlar" da yangi badge'lar ochilgan (rangda)

### 2. Dashboard ranking widget
1. Bir nechta karta review qiling (kamida 5 ta)
2. Dashboard'ga keling → "Bu haftaki o'rningiz" widget paydo bo'ladi
3. Hozir siz yagona faol user → 🥇 #1
4. Widget'ga bosing → `/leaderboard`'ga olib boradi

### 3. Public profile
1. URL'da: `http://localhost:3001/u/abdumalik` (sizning username'ingiz)
2. Avatar + daraja ring + level nomi
3. Streak stats
4. Yutuqlar grid
5. **Logout qilib ko'ring** — sahifa baribir ochiladi (auth talab qilmaydi)
6. URL'ni do'stingizga yuboring — ular ham ko'radi

**404 test:** `/u/notexistuser123` → "Bunday foydalanuvchi topilmadi"

### 4. Leaderboard clickable
1. `/leaderboard` ga keling
2. Har qator ustida hover qilsangiz border qaytadi
3. Bir qatorni bosing → o'sha foydalanuvchining `/u/[username]` ga o'tasiz

---

## Hozircha qilinmagan (kelajakda)

- **@username URL pattern** — hozir `/u/[username]`. Agar `/@abdumalik` xohlasangiz, middleware redirect yozish kerak (Next.js'da `@` URL'da workaround talab qiladi)
- **Public profile share button** — ulashish tugmasi (Twitter, Telegram intent'lari)
- **Badge tier visual** — bronze/silver/gold/legendary uchun ranglar (hozir hammasi bir xil ko'rinishda)
- **Profile achievements timeline** — qachon qaysi badge ochilgani

---

## Keyingi qadam

Phase 7 (Social) **to'liq tugatildi**.

Sizda hozir:
- ✅ Nur tizimi (9 daraja, level-up modal, profile luminance)
- ✅ Badges (10 ta, real-time toast)
- ✅ Leaderboard (weekly + all-time, clickable rows)
- ✅ Referrals (activation-gated, 10/oy cap)
- ✅ Public profiles (`/u/username`, no-auth)
- ✅ Dashboard ranking widget

**Endi Phase 10 — Production deploy** mantiqiy.
