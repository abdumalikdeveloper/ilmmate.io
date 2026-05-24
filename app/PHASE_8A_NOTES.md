# Phase 8a — Pre-Launch Power Features

**Status:** Tugatildi.

7 ta yangi feature qo'shildi. Mahsulot endi haqiqatan ham raqobatchilardan oldinroq turadi.

---

## Yangi imkoniyatlar

### 1. ELI5 — Sodda tushuntirish ✨

Material detail sahifasida **Aqlli konspekt** bo'limidagi har bir "Asosiy g'oya" ostida 2 ta yangi tugma:
- **"Sodda tushuntir"** — AI shu g'oyani 10 yoshli bolaga ham tushunarli qilib qayta yozadi
- **"Misol bering"** — AI 1-2 ta haqiqiy hayotdan misol keltiradi

**Cache:** Bir xil matn uchun AI faqat bir marta chaqiriladi. Keyingi marta natija darrov ko'rsatiladi.

**Kunlik chegara:** Kuniga 20 ta AI yordami (ELI5 + misollar birgalikda). Bu spam'dan saqlaydi.

### 2. Real-life example generator (Misol bering) 💡

ELI5 bilan birga. Lekin alohida fokus: **O'zbekiston kontekstida hayotdan misollar** — bozor, oshxona, choyxona, ko'cha, maktab.

AI sun'iy emas — har misol kichik hikoya (2-4 jumla, vizual va aniq).

### 3. AI Roadmap — Shaxsiy o'qish rejasi 🗺️

Yangi sahifa: **`/roadmap`** (mobile menu'da "Yo'l xaritasi")

**Qanday ishlaydi:**
1. Maqsadingizni yozasiz: "Kimyo imtihoniga tayyorlanish"
2. Necha kun, kuniga necha daqiqa, daraja (boshlovchi/o'rta/ilg'or)
3. AI ~15 soniyada **kun-bo'yi reja** tuzadi
4. Har kun: 1-4 ta aniq vazifa + bosqich badge (Asos/Amaliyot/Takror/Imtihon)

**Tracking:** Har kun "Bajardim" tugmasi. Progress bar yuqorida.

**Bir vaqtda 1 ta aktiv reja.** Yangi reja yaratganingizda eski avtomatik arxivlanadi.

### 4. Multi-format support — PPT + Rasm 📄

Endi qabul qilinadi:
- **PDF** ✓ (50 MB gacha)
- **Word (.docx)** ✓ (25 MB gacha)
- **PowerPoint (.pptx)** ✓ **YANGI** (40 MB gacha)
- **PNG, JPG, WebP** ✓ **YANGI** (15 MB gacha)

**PPTX parsing:** Har slayd matni alohida ajratiladi.

**Image OCR:** Gemini Vision orqali — bosma matn, qo'lyozma, matematik formulalar (LaTeX), jadvallar. **Qo'lyozma daftaringizning rasmini tashlasangiz ham ishlaydi.**

### 5. Quick Practice — 5 daqiqalik sinov ⚡

Yangi sahifa: **`/practice`**

**Maqsad:** Asosiy "Bugungi navbat" SM-2 rejimiga ta'sir qilmasdan tezkor mashq.

- 5/10/15/20 karta tanlash
- Tasodifiy kartalar
- Tap → javobni ko'rsatish → Keyingisi
- Yakunda — "Yana boshlash" yoki Bugungi navbat'ga o'tish

**Nur bermaydi**, **SM-2 jadvalini o'zgartirmaydi**. Bu sof mashq — boshqalarga ham tavsiya qilib bo'ladi.

### 6. Mistake Notebook — Xatolar daftari 📖

Yangi sahifa: **`/mistakes`**

**Avtomatik saqlash:** Har testda noto'g'ri javob bergan savol avtomatik xatolar daftariga tushadi.

Har xato uchun:
- Savol matni
- Sizning javobingiz (chizilgan)
- To'g'ri javob (yashil)
- Izoh

**Filter:** Hal qilinmagan / Hal qilingan / Hammasi

**Amallar:**
- ✓ Tushundim (hal qilingan deb belgilash)
- Qaytarish (hal qilinmagan'ga qaytarish)
- O'chirish

### 7. Dashboard widget'lari 🎯

Dashboard'da yangi qator: **Tezkor mashq** + **Xatolar daftari** kartochkalari.

- **Tezkor mashq** — yashil ramka, doim ko'rinadi (agar kartochkalar bor bo'lsa)
- **Xatolar daftari** — agar hal qilinmagan xato bor bo'lsa, orange ramka + soni. Aks holda kulrang "Tartibda"

---

## Yangi/o'zgargan fayllar

### AI funksiyalari (`packages/ai/src/`)
- `eli5.ts` — generateEli5(text, context)
- `example.ts` — generateRealLifeExamples(concept, context, count)
- `roadmap.ts` — generateRoadmap({goal, durationDays, dailyMinutes, level, context})
- `ocr.ts` — extractTextFromImage(buffer, mimeType)

### Backend routerlar (`packages/api/src/routers/`)
- `ai.ts` [yangi] — eli5 + examples (cache + daily cap 20)
- `roadmap.ts` [yangi] — create, getActive, markDayComplete, abandon
- `mistake.ts` [yangi] — list, counts, resolve, unresolve, delete, add
- `quiz.ts` [update] — auto-save mistakes after submission
- `review.ts` [update] — quickPractice endpoint
- `document.ts` [update] — PPTX + image branches

### DB schema (`packages/db/src/schema/learning.ts`)
- `roadmap` jadval
- `roadmap_day_completion` jadval
- `ai_explanation` jadval (cache)
- `mistake` jadval

### Processing (`packages/processing/src/`)
- `extract.ts` [update] — extractFromPptx (JSZip parsing)
- `package.json` [update] — jszip dependency

### Storage (`packages/storage/src/index.ts`)
- ALLOWED_FILE_TYPES — pptx + png/jpg/webp qo'shildi

### Frontend (`apps/app/`)
- `app/(app)/roadmap/page.tsx` [yangi] — Roadmap UI
- `app/(app)/practice/page.tsx` [yangi] — Quick practice UI
- `app/(app)/mistakes/page.tsx` [yangi] — Mistake notebook UI
- `app/(app)/materials/[id]/page.tsx` [update] — AI helpers in summary
- `components/ai-helper-buttons.tsx` [yangi] — ELI5 + Misol pills
- `components/practice-mistakes-row.tsx` [yangi] — Dashboard widget
- `components/upload-dropzone.tsx` [update] — PPTX/image accept
- `components/app-header.tsx` [update] — yangi nav linklar

---

## Ishga tushirish

```bash
cd ~/Desktop
mv ilmmate ilmmate-polish
unzip ~/Downloads/ilmmate-phase8a-prelaunch.zip
cp ilmmate-polish/.env.local ilmmate/.env.local

cd ilmmate
ln -s ../../.env.local apps/app/.env.local
docker-compose up -d
pnpm install                          # yangi dep: jszip
pnpm --filter @ilmmate/db db:push     # 4 ta yangi jadval yaratiladi
pnpm dev --filter @ilmmate/app
```

**Migration:** `db:push` yangi jadvallar qo'shadi:
- `roadmap`
- `roadmap_day_completion`
- `ai_explanation`
- `mistake`

Mavjud ma'lumotlarga ta'sir qilmaydi.

---

## Sinash rejasi

### 1. ELI5 + Real-life examples
1. Material'ga keling (yoki yangi yarating)
2. **Aqlli konspekt** ochilgach, har "Asosiy g'oya" ostida 2 ta pill: **"✦ Sodda tushuntir"** va **"◇ Misol bering"**
3. Birinchisini bosing → ~5 soniya AI yuklaydi → sariq box'da sodda tushuntirish + "Bu xuddi..." analogiya
4. Ikkinchisini bosing → yashil box'da hayotdan misollar
5. **Yopish** tugmasi natijani yashiradi
6. Qayta bosing — darrov ko'rinadi (cache)

### 2. AI Roadmap
1. Mobile menu yoki desktop nav'da **"Yo'l xaritasi"**
2. Maqsad: "Matematika imtihoniga tayyorlanish"
3. 30 kun, 60 daqiqa, "o'rta" daraja
4. **Reja tuzish** → ~15 soniya kuting → kun-bo'yi reja paydo bo'ladi
5. Bugungi kun **sariq** ramka bilan ajratilgan
6. **Bajardim** tugmasi → ✓ belgisi + progress bar oshadi
7. Yangi reja yaratsangiz — eski "abandoned" bo'ladi

### 3. PPTX yuklash
1. **Javon** sahifa → drag-drop yoki **Fayl tanlash**
2. PowerPoint (.pptx) faylni tashlang
3. Tayyor → slaydlardagi matn ajratiladi
4. AI flashkartalar, summary, quiz oddiy tarzda yaratiladi

### 4. Rasm yuklash (OCR)
1. Daftaringizning rasmini oling (yoki ekran rasmi)
2. **Fayl tanlash** → PNG/JPG tanlang
3. Gemini Vision matnni o'qiydi (~10-20 sek)
4. Tayyor → AI generation ishlaydi
5. **Qo'lyozma daftarni ham sinab ko'ring** — natija ajoyib bo'ladi

### 5. Tezkor mashq
1. Dashboard'da **"Tezkor mashq"** kartochka — yoki mobile menu
2. 10 ta karta tanlang
3. **Boshlash** → tasodifiy karta
4. Tap → orqasini ko'rsatadi
5. **Keyingisi** → keyingi karta
6. Yakunda — "Yana boshlash" yoki "Asosiy navbat"
7. **Nur bermaydi** va "Bugungi navbat" jadvaliga ta'sir qilmaydi

### 6. Xatolar daftari
1. Avval bir-ikki test topshiring, **biror savolga noto'g'ri javob bering**
2. Dashboard'da **"Xatolar daftari"** kartochka — endi orange ramka + soni
3. Bosing → barcha xato javoblar ro'yxati
4. Har xato: savol, sizning javobingiz (chizilgan), to'g'ri javob (yashil), izoh
5. **✓ Tushundim** → resolved bo'ladi
6. Filter chip'lar: Hal qilinmagan / Hal qilingan / Hammasi

---

## Texnik nuanslar

### AI cost cheklash
- ELI5 + Examples: **kuniga 20 ta** per user
- Cache: bir xil text uchun bir marta chaqiriladi
- Roadmap: cheklov yo'q (lekin har user bir vaqtda 1 ta aktiv)

### OCR sifati
- Gemini Vision juda yaxshi ishlaydi, lekin:
  - Rasm aniq bo'lishi kerak (xira emas)
  - Matn hajmi katta (kichik shrift qiyinroq)
  - Qo'lyozma — 80-90% aniqlik (oddiy yozuv)
  - Matematik formulalar — LaTeX shaklida (`x^2 + 2x = 0`)

### PPTX cheklovlari
- Faqat matn ajratiladi, **rasmlar yo'q**
- Slayd diagrammalari yo'q
- Speaker notes hozir o'qilmaydi (kelajakda qo'shsa bo'ladi)

### Mistake auto-save
- Faqat **quizdan** (`source: 'quiz'`)
- Flashcard "Bilmadim" — keyingi versiyada
- Manual qo'shish — backend tayyor, UI hozir yo'q (kelajakda)

---

## Hozircha qilinmagan (post-launch)

- **Flashcard "Bilmadim" → mistake'ga tushiradi** (oson kengaytma)
- **Manual mistake qo'shish UI** ("savol + javob" form)
- **YouTube transcript** — link orqali video'dan o'rganish
- **Handwriting daftar uchun maxsus rejim** — OCR'ni boshqacha promptlash
- **AI Roadmap + material link** — har kun vazifani materialdagi konkret kartalarga bog'lash
- **Smart weakness detection** — SM-2 ma'lumotlaridan zaif joylarni aniqlash

---

## Mahsulot holatining xulosasi

| Phase | Status |
|-------|--------|
| 0-5 | ✅ |
| Dashboard | ✅ |
| 6 — Nur tizimi | ✅ |
| 7a-b — Social | ✅ |
| Polish | ✅ |
| **8a — Pre-launch power** | ✅ ⭐ |
| 8 — Mobile + i18n | 🔜 (post-launch, 1 oydan keyin) |
| 9 — Premium | 🔜 (post-launch) |
| **10 — Production deploy** | 🔜 **KEYINGI** |

---

## Keyingi qadam

**Phase 10 — Production Deploy**. Mahsulot launch'ga tayyor.

Phase 10'da qilinadi:
1. **Supabase production** project + schema push
2. **Cloudflare R2 production** bucket + CORS
3. **Vercel deployment** (web + app)
4. **Domain DNS** (ilmmate.io → web, app.ilmmate.io → app)
5. **Env vars** production secrets
6. **Better-Auth cookies** — `.ilmmate.io` domain
7. **Sentry + PostHog** monitoring
8. **Resend** email integration (welcome, parol tiklash)
9. **Lighthouse audit**
10. **Launch posts** (Telegram, Instagram, Twitter)
