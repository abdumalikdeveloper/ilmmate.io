# Phase 6 — Nur tizimi + 9 daraja

**Status:** Tugatildi.

---

## Falsafa

**Asosiy printsip:** Nur — o'rganish natijasi, content yaratish emas.

Material yuklash, AI generatsiya (flashkarta/xulosa/test/aqliy xarita), Notes yozish — **Nur YO'Q**. Bu API costni oshirmaslik va spam'ni oldini olish uchun.

Nur faqat **aniq o'rganish faoliyati** uchun beriladi.

---

## Nur olish jadvali

| Action | Nur | Spam himoyasi |
|--------|-----|---------------|
| Karta Bilmadim/Qiyin | +1 | Bir karta uchun bir kun bir marotaba |
| Karta Yaxshi | +2 | Bir karta uchun bir kun bir marotaba |
| Karta Oson | +3 | Bir karta uchun bir kun bir marotaba |
| Quiz <50% | +5 | Kuniga 5 quizgacha |
| Quiz 50-79% | +10 | Kuniga 5 quizgacha |
| Quiz 80%+ | +20 | Kuniga 5 quizgacha |
| Kunlik streak | +5 | Avtomatik, kuniga 1 marta |
| 7 kunlik streak | +50 | Bir martalik |
| 30 kunlik streak | +200 | Bir martalik |
| 100 kunlik streak | +1000 | Bir martalik |
| VARK testidan o'tish | +100 | Bir martalik |

**Daily cap:** 200 Nur (milestone'lar bypass qiladi).

---

## 9 daraja

| # | Nomi | Nur talabi | Falsafa |
|---|------|------------|---------|
| 1 | **Uchqun** | 0 | Bilim olishga bo'lgan ilk intilish |
| 2 | **Shu'la** | 200 | Qorong'ulikdan yo'l topa boshlash |
| 3 | **Yog'du** | 1,000 | Barqarorlik — tizimli o'qish |
| 4 | **Olov** | 3,000 | Shijoatli davr — energiya to'la |
| 5 | **Mash'al** | 8,000 | Boshqalarni ham ruhlantiruvchi |
| 6 | **Ziyo** | 20,000 | Ziyoli shaxs — chuqur bilim |
| 7 | **Yulduz** | 50,000 | Tanilgan va hurmat qilinadigan |
| 8 | **Oy** | 120,000 | Mentor — yo'l ko'rsatuvchi |
| 9 | **Quyosh** | 300,000 | Bilim manbai — nur taratuvchi |

Faol foydalanuvchi (~40 Nur/kun) hisobiga:
- Shu'la (1-haftada)
- Yog'du (~1 oyda)
- Olov (~2 oyda)
- Mash'al (~6 oyda)
- Ziyo (~1.5 yilda)

So'nggi 3 ta daraja (Yulduz/Oy/Quyosh) — yillik prestige.

---

## Texnik amalga oshirish

### Backend

**`packages/api/src/nur-levels.ts`** — 9 ta daraja katalogi:
- `getLevelFor(nur)` — joriy daraja
- `getNextLevel(nur)` — keyingi daraja yoki null
- `getProgressToNext(nur)` — 0-1 fraction

**`packages/api/src/nur.ts`** — Nur ledger helper:
- `awardNur(db, args)` — markaziy funksiya, hammasini boshqaradi
  - Layer 1: Per-entity dedup (karta uchun bir kun bir marotaba)
  - Layer 2: Daily cap (200 Nur/kun, milestones bypass)
  - Layer 3: Milestone uniqueness (`nur_milestone` jadval)
- `reviewGradeToReason(grade)` — grade → reason mapping
- `quizScoreToReason(percent)` — percent → reason mapping
- `checkStreakMilestones(db, userId, streak)` — 7/30/100 kun bonus'larini tekshirib beradi

**Yangi `nurRouter`** — `getStatus`, `getHistory`, `getLevels`.

**Yangilangan routerlar:**
- `review.submitReview` — Nur + level-up info qaytaradi
- `quiz.submit` — Nur + 5 quiz/kun cap
- `vark.submitAttempt` — VARK bonus
- `activity.updateStreak` — daily_streak Nur (fire-and-forget)

### Database

**`user` jadval:**
- `nur_balance` text → **integer** (DEFAULT 0)

**`nur_transaction` jadval (mavjud edi):**
- `nur_transaction_user_ref_idx` indeks qo'shildi (dedup queries uchun)

**Yangi `nur_milestone` jadval:**
- `(user_id, milestone_key)` composite primary key
- One-time bonuses tracking

### Frontend

**`NurAvatar`** — Avatar + SVG ring + level name + progress %
- 3 mode: `full`, `compact`, `ring-only`
- Ring rangi darajadagi tonga moslangan
- Yulduz+ glow effect

**`NurLevelPill`** — Standalone pill ("Yog'du · 67% → Olov")

**`LevelUpModal`** — Full-screen celebration:
- Backdrop fade-in (ink + blur)
- Radial glow background (level rangida)
- Pulsing orb animatsiya
- Slide-up text + tagline
- "Davom etish" tugma

**`/profile` sahifa** — luminance effect:
- Fon Nur'ga qarab yorishadi (radial gradient, intensity 0-66% alpha)
- Yulduz+ uchun glow halo
- Katta level badge + tagline
- Progress bar + remaining Nur
- 9 ta daraja ro'yxati (passed/current/locked holatlari)
- So'nggi 20 transaktsiya tarixi

**`showNurToast(amount)`** — `+N Nur` toast helper.

**Today va Quiz sahifalari** — submit'dan keyin:
- `showNurToast` har amal uchun
- `showMilestoneToast` streak'lar uchun
- `LevelUpModal` daraja oshganda (400ms delay — toast'dan keyin)
- `utils.nur.getStatus.invalidate()` — avatar ringi yangilanadi

---

## Spam himoyasi — 3 qatlam

### Layer 1: Per-entity dedup (kartalar)

`awardNur` chaqirilganda, agar `refType + refId` berilgan bo'lsa va reason `card_*` bilan boshlansa:
- `nur_transaction` jadvalida bugungi yozuv borligi tekshiriladi
- Bor bo'lsa → 0 qaytariladi (`skipReason: 'already_today'`)

### Layer 2: Daily cap

Har Nur transaktsiyasidan oldin bugungi jami earnings hisoblanadi:
- `SUM(delta) WHERE created_at >= today AND delta > 0`
- Agar ≥ 200 → 0 qaytariladi (`skipReason: 'daily_cap'`)
- Yo'q bo'lsa, qolgan miqdor + amount'dan kichikrog'i beriladi

**Milestone'lar bypass qiladi.** 100 kunlik streak bonusi (+1000) daily cap'dan tashqarida — har holda olinadi.

### Layer 3: Milestone uniqueness

`nur_milestone` jadvali:
- Composite PK: `(user_id, milestone_key)`
- `awardNur` insert qiladi `ON CONFLICT DO NOTHING`
- Foydalanuvchi 100 kunlik streak'ga 1 marotaba yetadi, agar buzilib qayta tikilsa — **ikkinchi marotaba bonus yo'q**

### Quiz spam

`awardNur` quiz uchun maxsus cap'siz, lekin router level'da:
- Bugun bajarilgan `quiz_attempt` soni hisoblanadi
- Agar `> 5` → Nur **berilmaydi** (lekin attempt baribir saqlanadi va breakdown ko'rsatiladi)

---

## DB migration — DIQQAT

**`nur_balance` ustun turi text → integer ga o'zgartirildi.**

`pnpm --filter @ilmmate/db db:push` qilganda Drizzle quyidagini so'raydi:
```
Column 'nur_balance' is of type 'text' but expected to be 'integer'. 
Continue with USING cast? (Y/n)
```

`y` bosing. Drizzle avtomatik `USING nur_balance::integer` qo'shadi. Mavjud qiymatlar `'0'` → `0` konvertatsiya qilinadi.

Agar foydalanuvchilarda noaniq qiymatlar bo'lsa (masalan `''`), migration xato berishi mumkin. Yangi yaratilgan loyihada bunday holat yo'q, lekin agar shunday muammo bo'lsa:
```bash
docker exec -it ilmmate_postgres psql -U postgres -d ilmmate -c "UPDATE \"user\" SET nur_balance = '0' WHERE nur_balance = '' OR nur_balance IS NULL;"
```

---

## Sinash

### 1. DB push
```bash
pnpm --filter @ilmmate/db db:push
```

### 2. Karta review Nur
1. `/today` ga kiring
2. Bir kartani **"Oson"** bosing
3. Toast paydo bo'lishi kerak: **"+3 Nur"**
4. Avatar ringi (header'da) biroz to'ldiriladi
5. Boshqa kartani "Yaxshi" → +2 Nur
6. Xuddi shu kartani ertaga yana review qilsangiz — yana Nur (lekin bugun ikkinchi marotaba — yo'q)

### 3. Daraja oshish
Agar 200 Nur'ga yetsangiz (Shu'la):
- Toast'dan keyin **LevelUpModal** ochiladi (400ms keyin)
- "Yangi daraja: Shu'la" + tagline
- Animatsion pulsing orb (yellow)
- "Davom etish" tugmasini bosing → modal yopiladi
- Avatar ringi rangi o'zgaradi

### 4. Quiz Nur
1. Bir quiz topshiring (80%+)
2. Result ekraniga keladi
3. Toast: **"+20 Nur · Test yakunlandi"**
4. Ikkinchi quiz, uchinchi... — har biri Nur
5. 6-quiz dan keyin — Nur YO'Q (cap)

### 5. Profile sahifa
1. Header'da avatar'ga bosing
2. `/profile` ga o'tasiz
3. Yuqorida — siz katta avatar + level badge + tagline
4. Pastida — progress bar va keyingi darajagacha qancha Nur kerakligi
5. 9 ta darajalar ro'yxati (joriy darajangiz highlighted)
6. So'nggi Nur tarixi
7. **Fon Nur'ga qarab yorishadi:**
   - Uchqun → oddiy cream
   - Shu'la → biroz yellow tongacha
   - ...
   - Quyosh → kuchli yorug'lik

### 6. VARK bonus
Hali VARK qilmagan profil bilan:
1. `/onboarding/vark` (yoki `/dashboard` → "Testni boshlash")
2. Test topshirish
3. **+100 Nur** olinadi (bir marotaba)
4. Agar profile balansingiz 0 edi → 100 Nur → endi Shu'la darajaga yaqin

---

## Hozircha qilinmagan

- **Streak milestones eski user'larga retroaktiv** — agar user allaqachon 30 kunlik streak'da bo'lsa, 30-bonus avtomatik berilmaydi. Faqat keyingi review bilan beriladi. Bu eng oddiy yo'l. Migration script bilan retroactive qilish mumkin (kelajakda).
- **Mavjud VARK qilgan user'larga +100 retroaktiv** — siz so'ragandingiz, lekin Phase 6 bu sessiyada bu qilinmadi. Migration script kerak. Kelajakda alohida script yozaman.
- **Nur leaderboard** — Phase 7 (Social)
- **Nur'ni sarflash (badge, premium)** — Phase 9
- **Streak break notification** — Phase 7+

---

## Keyingi qadam

Sizning to'liq AI ta'lim platformangiz endi 7 ta dastgoh va Nur tizimi bilan tayyor:

1. ✅ Flashkartalar + SM-2 + Nur
2. ✅ Aqlli konspekt
3. ✅ Test + Nur
4. ✅ Aqliy xarita
5. ✅ Izohlar
6. ✅ Statistika + Streak + Nur
7. ✅ **9 daraja tizimi** (yangi)

Endi:
- **Phase 10** — Production deploy (real foydalanuvchilar)
- **Polish** — kichik xatolar
- **VARK retroactive script** — eski user'larga +100

Nur tizimi ishlasa — Phase 10 ga o'tamiz.
