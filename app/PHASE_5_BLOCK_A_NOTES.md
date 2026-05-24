# Phase 5 Block A — Spaced Repetition (SM-2) + Bugungi navbat

**Status:** Tugatildi. Foydalanuvchi flashkartalardan haqiqatdan o'rganishi mumkin.

---

## Nima qilindi

### SM-2 algoritmi

`packages/api/src/sm2.ts` — Anki-style spaced repetition.

4 ta baholash:
- **0 (Bilmadim):** 1 daqiqada qaytadi
- **1 (Qiyin):** 1-3 kun (ease pasayadi)
- **2 (Yaxshi):** 4-6 kun (ease saqlanadi)
- **3 (Oson):** 7+ kun (ease oshadi)

Algoritm `ease`, `interval`, `repetitions` qiymatlarini hisoblaydi va keyingi `dueAt` ni belgilaydi. 21+ kunlik interval — "mukammal" (mastered).

### Yangi tRPC router: `review`

3 ta procedure:
- `getDueCards({ documentId?, limit })` — bugungi navbat (overdue oldin)
- `submitReview({ cardId, grade })` — baholang → SM-2 yangilaydi → `dueAt` belgilaydi
- `getStats()` — `{ total, due, mastered }`

### Yangi sahifa: `/today`

Bugungi navbat sahifasi:
- Bittadan flashkarta ko'rsatiladi
- "Javobni ko'rsatish" tugmasi → orqa tomon ochiladi
- 4 ta tugma: Bilmadim / Qiyin / Yaxshi / Oson (har biri o'z rangi va keyingi vaqt hint'i bilan)
- Progress bar tepada
- Tugagach: "Tabriklayman" ekrani

`?documentId=...` query param bilan — faqat shu material kartalarini ko'rsatadi.

### Dashboard yangilanishi

Eski placeholder "Bugungi maqsad" bo'limi haqiqiy widget bilan almashtirildi: `TodayQueueWidget`.

3 ta holat:
1. **Hech qanday karta yo'q** → "Material yuklang" CTA
2. **Hammasi bajarilgan** → "Bugun tinch" yashil panel
3. **Kartalar bor** → soni + statistika + "Takrorlashni boshlash" tugmasi

Statistika 3 ta kartochkada: Jami / Mukammal / Bugun.

### Navigatsiya

`AppHeader`ga **"Bugungi navbat"** havolasi qo'shildi: Bosh sahifa · Bugungi navbat · Kutubxona.

### Material detal

Flashkartalar bo'limida endi **"Mashq qilish"** tugmasi bor. Bosish — to'g'ri `/today?documentId=...` ga olib boradi.

---

## Sinash qadamlari

### 1. Loyihani yangilash

```bash
cd ~/Desktop
mv ilmmate ilmmate-phase4
unzip ~/Downloads/ilmmate-phase5-blockA.zip
cp ilmmate-phase4/.env.local ilmmate/.env.local

cd ilmmate
ln -s ../../.env.local apps/app/.env.local
docker-compose up -d
pnpm install
pnpm dev --filter @ilmmate/app
```

Schema o'zgarmagan — `db:push` kerak emas.

### 2. Sinov ssenariylari

**A. Birinchi mashq sessiyasi:**

1. Avval material yuklang va flashkarta yarating (oldingi sessiyada qilgansiz)
2. Material detalida **"Mashq qilish"** tugmasi
3. `/today?documentId=...` sahifasiga o'tasiz
4. Birinchi karta ko'rinadi — savol bilan
5. "Javobni ko'rsatish" → javob ochiladi
6. 4 ta tugmadan birini bosing:
   - **Bilmadim** → karta 1 daqiqada qaytadi
   - **Qiyin** → 1-3 kun
   - **Yaxshi** → 1-6 kun
   - **Oson** → 4+ kun
7. Keyingi karta avtomatik ochiladi
8. Hammasi tugagach — "Tabriklayman" ekrani

**B. Dashboard'da kuzatish:**

1. `/dashboard` ga qayting
2. "Bugungi maqsad" bo'limida endi haqiqiy ma'lumotlar:
   - Necha karta bor / mukammal / bugun
   - Progress bar
3. "Takrorlashni boshlash" tugmasi `/today` ga olib boradi

**C. SM-2 ishlashini tekshirish:**

1. Bir kartani **"Bilmadim"** deb belgilang
2. Dashboard'ga qayting → shu karta hali ham "due" hisoblanadi (1 daqiqada qaytadi)
3. Boshqa kartani **"Oson"** deb belgilang
4. Dashboard'da — shu karta endi "due" emas (4 kunda qaytadi)
5. DB'da tekshirish (`docker exec -it ilmmate_postgres psql -U postgres -d ilmmate`):
   ```sql
   SELECT front, ease, interval, repetitions, due_at FROM flashcard;
   ```

---

## Texnik qarorlar

### Nima uchun SM-2, FSRS emas?

SM-2 — klassik, mashhur, sodda. Anki uni 20+ yil ishlatadi. FSRS yangiroq va sifatliroq, lekin murakkab va katalogli ma'lumot kerak. MVP uchun SM-2 yetadi.

Phase 7+ da FSRS'ga o'tish mumkin (interface bir xil — DB'da `ease`, `interval` ustun nomlari saqlanadi).

### Nima uchun 4 ta tugma, 6 emas?

Klassik SM-2 6 ta grade (0-5) ishlatadi. Bu mobil UX uchun ko'p. Anki ham 4 ta tugmaga aylantirilgan (Again, Hard, Good, Easy). Bu pattern foydalanuvchi uchun tushunarli va telefon ekranida sig'adi.

### "Mastered" definitsiyasi

Anki konvensiyasi — 21+ kun interval'i `mastered`. Bu chunki SM-2'da 21 kun = ~3 ta muvaffaqiyatli takrorlash. Foydalanuvchi 21 kunlik intervaldagi kartani 90%+ ehtimol bilan eslay oladi.

### Cards held in memory during session

`/today` sahifa bir marotaba 20 ta karta yuklaydi va ularni client'da saqlaydi. Har reviewdan keyin **refetch qilmaymiz** — bu loading state ko'rsatishni oldini oladi. Bu UX optimizatsiyasi.

---

## Hozircha ishlamaydigan narsalar

- **Quiz mode** — Block B
- **Mind map** — Block C
- **Notes** — Block D
- **Statistika tarixi** — bugungi statistikadan tashqari hech narsa (kunlik graph yo'q)
- **Streak counting** — kunlik ketma-ketlik (Phase 6 gamification'da)
- **Nur reward** — har review uchun Nur olish (Phase 6)

---

## Block B'ga o'tish

Block B — Quiz mode:
- AI savol-javob testlari yaratadi
- Multiple choice (4 ta variant) va open-ended
- Taymer
- Natija ekrani
- Quiz history
- Xato daftarchasi (noto'g'ri javoblar)

Vaqt: 1 sessiya.
