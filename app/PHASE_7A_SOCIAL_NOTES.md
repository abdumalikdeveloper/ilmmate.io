# Phase 7a — Social: Badges + Leaderboard + Referrals

**Status:** Tugatildi.

---

## 3 ta yangi tizim

### 1. Badges — 10 ta yutuq belgisi

10 ta minimal badge, sifatli. **Nur bermaydi** — bu sof tasdiq tizimi (recognition only). Foydalanuvchi har badge'ni "haqiqiy yutuq" deb his qiladi.

| # | Badge | Sharti | Tier |
|---|-------|--------|------|
| 1 | 🌱 Yangi yo'lovchi | 1 material yuklash | bronze |
| 2 | 📚 Kitobxon | 10 material | silver |
| 3 | 🎯 Mergan | 100% test natija | silver |
| 4 | 🔥 Yetti kun | 7 kunlik streak | bronze |
| 5 | ⚡ O'ttiz kun | 30 kunlik streak | gold |
| 6 | 💯 Yuz kun | 100 kunlik streak | legendary |
| 7 | 🃏 Yuz karta | 100 reviewed kartalar | silver |
| 8 | 🧠 Bilim qidiruvchi | VARK testidan o'tish | bronze |
| 9 | 🌟 Yulduzga yetdi | Yulduz darajaga (50k Nur) | gold |
| 10 | ☀️ Quyoshga yetdi | Quyosh darajaga (300k Nur) | legendary |

Har faoliyat (review/quiz/material/VARK) fire-and-forget `checkAndUnlockBadges()` chaqiradi. Badge ochilganda — DB'ga yoziladi, lekin foydalanuvchi xabardor qilinmaydi (Phase 7b'da toast qo'shamiz).

### 2. Leaderboard — Reyting jadvali

Toggle bilan **Haftalik** va **Doimiy**.

**Haftalik:** ISO hafta (Dushanba 00:00 server vaqti), `SUM(nur_transaction.delta) WHERE created_at >= weekStart AND delta > 0` bo'yicha guruhlangan. Top 50 ko'rsatadi.

**Doimiy:** `user.nurBalance DESC` — lifetime balance.

Foydalanuvchi top 50'da bo'lmasa, alohida "Sizning o'rningiz" qatori pastida ko'rsatiladi (raw SQL bilan rank hisoblanadi).

Birinchi 3 o'rin uchun 🥇🥈🥉 medal emoji.

### 3. Referrals — Activation-gated

**Falsafa:** Spam yo'q. Faqat **faol bo'lgan** do'st uchun bonus.

**Flow:**
1. Foydalanuvchi `/profile`'ga keladi → server `referral_code` jadvalida o'ziga kod yaratadi (lazy, 7 ta belgili).
2. Foydalanuvchi havolani ulashadi: `http://localhost:3001/signup?ref=ABC123`
3. Do'st `?ref=CODE` bilan ro'yxatdan o'tadi → server `referral` jadvalga `pending` yozadi.
4. Do'st **1 ta material yuklab + 5 ta karta review qilsa** → `qualified` ga aylanadi, taklif etuvchiga **+100 Nur** beriladi.

**Anti-fraud:**
- **Limit:** Inviter bir oyda max 10 ta qualified referral
- **Self-referral:** Inviter o'z kodi bilan o'zini ro'yxatdan o'tkazolmaydi
- **Duplicates:** Bir invitee faqat 1 marotaba referred bo'la oladi

**Daily cap bypass:** Referral bonusi 200 Nur kunlik cap'dan tashqari (alohida nur_transaction insert, awardNur'dan o'tmaydi).

---

## DB jadvallari (yangi)

```
referral_code
  code         varchar(12) PK
  owner_id     text → user.id
  created_at   timestamp
  expires_at   timestamp (nullable, hozir hech qachon)

referral
  id            uuid PK
  inviter_id    text → user.id
  invitee_id    text → user.id
  code          varchar(12)
  status        varchar(16)   -- 'pending' | 'qualified'
  signed_up_at  timestamp
  qualified_at  timestamp (nullable)
  
  Indexes:
    - referral_inviter_idx (inviter_id, status)
    - referral_invitee_idx (invitee_id)
```

---

## Backend fayllar

- `packages/api/src/badges.ts` — 10 ta BADGES katalogi + `checkAndUnlockBadges(db, userId)`
- `packages/api/src/leaderboard.ts` — `getWeeklyLeaderboard`, `getAllTimeLeaderboard`
- `packages/api/src/referral.ts` — `getOrCreateReferralCode`, `registerReferralOnSignup`, `checkAndQualifyReferral`, `getReferralStats`
- `packages/api/src/routers/social.ts` — yangi router:
  - `getBadges` — 10 ta badge + unlocked status
  - `getLeaderboard({ period: 'weekly' | 'all_time' })` — top 50 + myEntry
  - `getReferralCode` — code + shareUrl + stats
  - `applyReferralCode({ code })` — signup paytida chaqiriladi

**Ulanishlar:**
- `review.submitReview` — fire-and-forget `checkAndUnlockBadges` + `checkAndQualifyReferral`
- `document.confirmUpload` va `document.createFromText` — bir xil ikkita check
- `quiz.submit` — `checkAndUnlockBadges` (Mergan badge uchun)
- `vark.submitAttempt` — `checkAndUnlockBadges` (Bilim qidiruvchi uchun)

---

## Frontend fayllar

- `apps/app/app/(app)/leaderboard/page.tsx` — yangi sahifa, toggle, top 50, my position
- `apps/app/app/(app)/profile/page.tsx` — 2 ta yangi seksiya:
  - **Yutuqlar** — 10 ta badge grid (unlocked color, locked grayscale)
  - **Do'st taklif eting** — share URL + Nusxa olish + stats (3 ta: Faol/Kutilmoqda/Nur olindi)
- `apps/app/app/(auth)/signup/page.tsx` — `useSearchParams` orqali `?ref=` qabul qiladi, signup'dan keyin `applyReferralCode` chaqiradi
- `apps/app/components/app-header.tsx` — yangi "Reyting" nav link

---

## Ishga tushirish

```bash
cd ~/Desktop
mv ilmmate ilmmate-phase6
unzip ~/Downloads/ilmmate-phase7a-social.zip
cp ilmmate-phase6/.env.local ilmmate/.env.local

cd ilmmate
ln -s ../../.env.local apps/app/.env.local
docker-compose up -d
pnpm install
pnpm --filter @ilmmate/db db:push
```

**Migration:** Drizzle 2 ta yangi jadval yaratadi (`referral_code`, `referral`). Hech qanday interactive prompt yo'q. Hammasi avtomatik.

Keyin:
```bash
pnpm dev --filter @ilmmate/app
```

---

## Sinash rejasi

### 1. Badges
1. `/profile`'ga kiring
2. Yutuqlar bo'limi ko'rinadi
3. Sizda allaqachon: 🌱 Yangi yo'lovchi, 🧠 Bilim qidiruvchi (VARK qilingan), va boshqalar
4. 100 ta karta review qilsangiz → 🃏 Yuz karta ochiladi
5. **Eslatma:** Toast bermaymiz hozircha — keyingi sessiyada qo'shamiz

### 2. Leaderboard
1. Header'da yangi **Reyting** link bosing
2. Haftalik toggle default — top 50 ko'rinadi
3. Sizning o'rningiz highlighted (yellow-soft fon)
4. Doimiy toggle bosing — lifetime ranking
5. Faqat siz lokal'da bor — `#1` bo'lib turadi

### 3. Referral
1. `/profile`'ga keling
2. "Do'st taklif eting" seksiyasi pastida
3. Havolani nusxa oling (`http://localhost:3001/signup?ref=ABC1234`)
4. **Yangi browser/incognito** oching, havolaga kiring
5. Yangi email/username bilan ro'yxatdan o'ting
6. Onboarding'dan o'ting, 1 material yuklang, 5 ta karta "Yaxshi" baholang
7. Birinchi browser'da `/profile`'ga keling — "Faol do'stlar: 1" va "Nur olindi: 100"
8. Sizning Nur balansingiz +100 oshgan

---

## Hozircha qilinmagan (kelajakda)

- **Badge unlocked toast** — hozir foydalanuvchi sezmaydi, faqat profile'da ko'radi
- **Reyting reset job** — haftalik avtomatik. Hozir runtime'da hisoblanadi (SQL query har gal yangi)
- **Referral notification email** — do'st qualified bo'lgandagi email
- **Referral cap (10/oy)** soft cap — limit yetganda taklif qabul qilinadi lekin Nur berilmaydi (status 'qualified' bo'ladi)
- **Public profile pages** — `/@username` — boshqa user'larning level/badge'larini ko'rish

---

## Keyingi qadam

Phase 7a tugatildi. Endi:

1. **Phase 10** — Production deploy (real foydalanuvchilar bilan referral sinash mumkin bo'ladi)
2. **Phase 7b** — Badge toast + email notifications
3. **Phase 8** — Mobile + i18n
