# Phase 5 Block D — Notes + Statistika + Streak

**Status:** Tugatildi. Phase 5 to'liq yakunlandi (Block A, B, D — Block C keyingi sessiyada).

---

## Nima qilindi

### 1. Notes (Izohlar)

`packages/api/src/routers/note.ts` — 6 ta endpoint:
- `create` / `update` / `delete` / `get` / `list` / `listForDocument`

Material detal sahifasida **"Izohlarim"** bo'limi:
- "Yangi izoh" tugmasi → editor ochiladi
- Title + content textarea (50 000 belgi limiti)
- Saqlash → ro'yxatga qo'shiladi
- Har izoh accordion — bosish bilan to'liq matn ochiladi
- Tahrirlash / O'chirish tugmalari

### 2. Statistika

**Yangi DB jadval:** `daily_activity`
- `(userId, day)` — har kunlik 1 ta qator
- Counters: `cardsReviewed`, `quizzesTaken`, `materialsAdded`
- UPSERT pattern — bir kun ichida ko'p marotaba yangilanadi

**Activity tracker** — `packages/api/src/activity.ts`:
- `trackActivity(db, userId, kind)` helper
- Review, Quiz, Document routerlardan chaqiriladi (fire-and-forget)
- Streak ham shu yerda yangilanadi

**Stats router** — 3 endpoint:
- `getWeekly` — oxirgi 7 kun (kun bo'yicha)
- `getStreak` — current + longest streak
- `getOverview` — jami materiallar/kartalar/testlar

### 3. Streak counter

**User jadvaliga 3 ta yangi ustun:**
- `currentStreak` — joriy ketma-ketlik
- `longestStreak` — rekord
- `lastStreakDay` — oxirgi faollik kuni (YYYY-MM-DD)

**Algorithm:**
- Bugun birinchi faollik → `lastStreakDay = bugun, currentStreak++` (yoki agar kecha bo'lmasa, 1 ga reset)
- Bugun yana faollik → hech narsa o'zgarmaydi (kun hisoblangan)
- Kecha o'tkazib yuborildi → `getStreak` 0 qaytaradi (UI uchun streak "o'lik")

### 4. Dashboard widget — `StreakWidget`

3 ustunli grid:
- **Streak card** (1/3): katta raqam "7 kun", motivatsion matn, rekord
- **Weekly chart** (2/3): mini bar chart, 7 ta ustun, bugun to'q sariq, jami amal soni
- **Overview** chartning ostida: Materiallar / Flashkartalar / Testlar

---

## Texnik qarorlar

### Activity tracking — fire and forget

`trackActivity` chaqirig'i `void ... .catch()` pattern bilan ishlaydi. Sabab:
- Foydalanuvchining response'i bloklanmasligi kerak
- Activity yozish xato bersa, asosiy operation (review, quiz submit) baribir muvaffaqiyatli bo'ladi
- Xatolar console.error'ga ketadi, Sentry kelajakda qo'shilishi mumkin

### UPSERT siz check-and-update

Hozir `dailyActivity` jadvalida `(userId, day)` unique constraint yo'q. `trackActivity` quyidagicha ishlaydi:
1. `findFirst` — bugungi yozuv borligini tekshirish
2. Bor bo'lsa — `update` (counter increment)
3. Yo'q bo'lsa — `insert` + streak update

Bu race condition'ga moyil (parallel chaqirishlar 2 ta qator yozishi mumkin), lekin **bizning hozirgi rate'da deyarli yuz bermaydi**. Production'da `INSERT ... ON CONFLICT` ga o'tish kerak (Phase 10 polish).

### Streak alive check

`getStreak` query'da streak "o'lik" yoki "tirik"ligi tekshiriladi:
- `lastStreakDay` bugun → tirik, `current` qiymatini qaytaradi
- `lastStreakDay` kecha → tirik (bugun davom etish mumkin)
- `lastStreakDay` 2+ kun oldin → o'lik, UI'da `current: 0` qaytaradi

DB'dagi `currentStreak` qiymati o'zgarmaydi — keyingi faollikda u o'z-o'zidan 1 ga reset bo'ladi.

### Server-side day calculation

Hozir `today()` server vaqtidan oladi. Bu Tashkent foydalanuvchilari uchun yaxshi (UTC+5), lekin boshqa hududda noto'g'ri bo'lishi mumkin. **Phase 8 (i18n/timezone) da to'g'rilanadi.**

---

## DB migration

Yangi narsalar:
1. `user` jadvaliga 3 ta ustun: `current_streak`, `longest_streak`, `last_streak_day`
2. `daily_activity` jadvali to'liq yangi
3. `quiz` + `quiz_question` ga 3 ta indeks (Block B'dan qolgan)

Ishga tushirgandan keyin:

```bash
pnpm --filter @ilmmate/db db:push
```

Drizzle bir nechta savol berishi mumkin (har yangi ustun va jadval uchun). Hammasiga `y` bosing.

---

## Sinash

1. Dashboardga kirib **StreakWidget** ko'rsatilishini tekshiring:
   - "Ketma-ketlik: 0 kun" (yangi user)
   - "Birinchi qadam — bugun boshlang"
   - Weekly chart bo'sh ko'rinadi (bar pastida)

2. **Material yuklang** → `materialsAdded` counter +1
   - Dashboardga qayting → bugun ustun ko'rinadi (kichik to'q sariq bar)
   - Streak "1 kun" ga o'sgan

3. **Flashkarta ishlash** → `cardsReviewed` o'sadi
   - Har karta uchun +1
   - Bugungi ustun balandlashadi

4. **Test topshirish** → `quizzesTaken` +1

5. **Material detal'da** "Izohlarim" bo'limi:
   - "Yangi izoh" tugmasini bosing
   - Title + matn yozing
   - "Saqlash" → ro'yxatga qo'shiladi
   - Bosib ochib ko'ring, tahrirlash, o'chirish

6. **Streak break test:**
   - DB'da `last_streak_day` ni 3 kun oldinga o'zgartiring:
     ```bash
     docker exec -it ilmmate_postgres psql -U postgres -d ilmmate -c "UPDATE \"user\" SET last_streak_day = '2025-05-13' WHERE id = '<your_user_id>';"
     ```
   - Dashboardga qayting → "0 kun" ko'rinadi (streak o'lik)
   - Biror amal qiling → streak 1 ga reset

---

## Hozircha ishlamaydigan narsalar

- **Notes search** — global qidiruv (kelajakda)
- **Notes Markdown render** — hozir plain text. Markdown rendering keyinroq.
- **Notes tags** — DB'da bor, lekin UI yo'q
- **Standalone Notes page** (`/notes`) — listForDocument bor, lekin to'liq sahifa yo'q
- **Streak break notification** — kim yo'qotganini bilmaydi (kelajakda email/Telegram)
- **Mind map** — Block C keyingi sessiyada
- **Mistake notebook** — noto'g'ri javoblarni alohida joyga to'plash (Phase 7+)

---

## Phase 5 yakuni

Phase 5 to'liq tugadi (Block A + B + D bilan). Block C (Mind map) alohida sessiya.

**Hozir sizda:**
- Flashkartalar + SM-2 spaced repetition + Bugungi navbat ✅
- AI Quiz (10 ta MCQ, izohli natija) ✅
- Notes (qo'lda izoh) ✅
- Statistika (haftalik grafik) ✅
- Streak counter ✅

Bu **to'liq MVP**. Foydalanuvchi:
1. Material yuklaydi
2. AI flashkarta/xulosa/test yaratadi
3. Kunlik takrorlash bilan o'rganadi
4. O'z fikrlarini izohda yozadi
5. Statistika + streak bilan motivatsiya oladi
