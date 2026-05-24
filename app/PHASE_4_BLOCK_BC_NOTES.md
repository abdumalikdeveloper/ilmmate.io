# Phase 4 Block B + C — Text Extraction + AI Generation

**Status:** Tugatildi. Foydalanuvchi material yuklab, AI'dan flashkartalar va xulosa olishi mumkin.

---

## Nima qilindi

### Yangi paket: `@ilmmate/processing`

Matn ajratish uchun:
- `extractFromPdf(buffer)` — pdf-parse orqali
- `extractFromDocx(buffer)` — mammoth orqali
- `extractFromR2({ key, sourceType })` — R2'dan to'g'ridan-to'g'ri

Hammasi `ExtractionResult` qaytaradi: `{ text, pageCount, approxTokens }`.

### Yangi paket: `@ilmmate/ai`

Gemini 2.0 Flash bilan ishlash:
- `generateText({ prompt, systemPrompt, ... })` — oddiy matn javob
- `generateJson<T>({ prompt, systemPrompt, ... })` — JSON javob (structured)
- `generateFlashcards({ sourceText, documentTitle, count })` — 5-25 ta savol-javob
- `generateSummary({ sourceText, documentTitle })` — title + keyPoints + tldr

### DB yangilanishi

`packages/db/src/schema/learning.ts`:
- `flashcard` jadval'iga `difficulty` ustuni qo'shildi ('easy' | 'medium' | 'hard')
- `flashcard_doc_idx` indeks qo'shildi
- Yangi `summary` jadval — har material uchun bitta xulosa

### tRPC: document router yangilandi

Yangi procedures:
- `generateFlashcards({ documentId })` — Gemini'ga so'rov, eski kartalarni almashtirib, yangilarini saqlaydi
- `getFlashcards({ documentId })` — material uchun barcha kartalarni qaytaradi
- `generateSummary({ documentId })` — Gemini'ga so'rov, eski xulosani almashtirib, yangisini saqlaydi
- `getSummary({ documentId })` — material xulosasini qaytaradi (yoki null)

`confirmUpload` endi sinxron ravishda text extraction qiladi:
- `queued → processing → ready` (yoki `failed`)
- 1-5 soniya odatda kichik PDF'lar uchun
- Status muvaffaqiyatsiz bo'lsa, foydalanuvchi sababini ko'radi

### UI yangilanishi

Material detalida:
- "Flashkartalar" tugmasi → 12 ta savol-javob yaratiladi
- "Aqlli konspekt" tugmasi → title + keyPoints + tldr yaratiladi
- Yaratilgandan keyin pastda ko'rsatiladi
- Flashkartani bosib **flip** qilish mumkin (savol → javob)
- "Qayta yaratish" tugmasi mavjud (mavjud natijani almashtiradi)

### `next.config.ts`

`pdf-parse` va `mammoth` — bu paketlar **server-only** (CJS, native deps). Ularni `serverExternalPackages` ga qo'shdim. Aks holda Next.js bundler ularni client'da bundling qilishga uringan va xato bergan bo'lardi.

---

## Sinash qadamlari

### 1. Loyihani yangilash

```bash
cd ~/Desktop
mv ilmmate ilmmate-phase4-blockA
unzip ~/Downloads/ilmmate-phase4-blockBC.zip
cp ilmmate-phase4-blockA/.env.local ilmmate/.env.local

cd ilmmate
ln -s ../../.env.local apps/app/.env.local
docker-compose up -d

# Yangi paketlar o'rnatiladi
pnpm install

# DB schema yangilandi — push qilish kerak
pnpm --filter @ilmmate/db db:push
```

Drizzle savol berishi mumkin (`y` bosing).

### 2. Ishga tushirish

```bash
pnpm dev --filter @ilmmate/app
```

### 3. Sinov ssenariylari

**A. PDF yuklab AI'dan natija olish:**

1. `localhost:3001/materials` → PDF yuklang
2. **Yuklash tugashi bilan** matn avtomatik ajratiladi (1-5 sek)
3. Material detal sahifasiga o'tasiz, status "Tayyor"
4. "Flashkartalar" tugmasini bosing → 5-15 soniya kuting
5. 12 ta flashkarta paydo bo'ladi, har birini bosib ko'ring
6. "Aqlli konspekt" tugmasini bosing → 5-10 soniya kuting
7. Xulosa paydo bo'ladi: title + TLDR + 3-7 ta key points

**B. Matn yopishtirib AI'dan natija olish:**

1. "Matn yopishtirish" rejimi
2. Sarlavha + uzun matn (kamida 500 belgi yaxshi bo'ladi)
3. "Saqlash" → darrov ready holatda
4. AI tugmalari ishlatib ko'ring

**C. Qayta yaratish:**

1. Flashkarta yoki xulosa yaratilgandan keyin
2. Tugma matni "Qayta yaratish" bo'lib o'zgaradi
3. Bosish → eski natija o'chiriladi, yangisi yaratiladi

---

## Texnik qarorlar

### Nima uchun `confirmUpload` sinxron extraction qiladi?

Variantlar:
1. **Sinxron** (joriy yondashuv): tRPC so'rovi 1-5 soniyada javob qaytaradi. Foydalanuvchi `/materials/[id]` ga o'tganda material allaqachon tayyor.
2. **Asinxron** (`waitUntil` Vercel): tRPC darrov javob qaytadi, extraction fonda. UI polling qilishi kerak.
3. **Queue** (Inngest, BullMQ): To'g'ri yondashuv, lekin infrastruktura kerak.

Hozir 1-variant — eng oddiy, kichik fayllar uchun yetadi. Katta PDF'lar (50 MB) timeout berishi mumkin (Vercel'da 10 sec hot lambda limit). Phase 9'gacha bunga ehtiyoj yo'q.

### Nima uchun Gemini 2.0 Flash?

- Eng arzon ($0.10/1M input)
- O'zbek tilini yaxshi tushunadi
- 1M token context (katta PDF'lar uchun)
- Free tier saxiy (1500 req/kun)
- JSON mode native qo'llab-quvvatlaydi (Zod parsing ishonchli)

### Rate limiting — qayerda?

Hozircha YOQ. Foydalanuvchi cheksiz generation qila oladi. Bu Phase 4'da intentional — sinash uchun.

Phase 5 yoki Phase 9'da qo'shamiz: kuniga 5 ta generation bepul tier uchun. Upstash Redis bilan oson.

### Xato holatlari

- **`failed` status:** Foydalanuvchi material'ni o'chirib, qaytadan yuklaydi. Hozir "Retry" tugmasi yo'q — keyinroq qo'shamiz.
- **Gemini xato beradi:** Toast'da ko'rsatiladi, eski natija saqlanib qoladi.
- **JSON parse fails:** Zod xato matnini logga yozadi, foydalanuvchiga umumiy xato ko'rsatiladi.

---

## Hozircha ishlamaydigan narsalar

- **Audio/video/OCR upload:** Faqat PDF + DOCX + matn. Boshqalari Phase 8+ da.
- **Rate limiting:** Cheksiz generation hozircha.
- **Caching:** Har "qayta yaratish" yangi AI so'rov yuboradi. Idential prompt'larni cache qilmayapmiz.
- **Streaming AI:** Hozircha block-mode (5-15 sek kutish). Streaming Phase 5'da.
- **Difficulty filtering:** Hamma flashkartalar bir joyda ko'rinadi. Qiyinligi bo'yicha filter Phase 5'da.
- **Flashcard study mode:** Hozircha faqat ko'rish. Spaced repetition Phase 5'da.

---

## Phase 4 yakunlandi

✅ Block A — Upload + Storage
✅ Block B — Matn olish
✅ Block C — AI generation

**Foydalanuvchi endi ilmmate'dan real qiymat oladi:**
1. Material yuklaydi
2. AI avtomatik undan flashkarta yaratadi
3. AI avtomatik xulosa qiladi
4. Hammasini ko'rib o'qiy oladi

Bu **MVP ning eng asosiy qismi**. Endi Phase 5'da bu materiallar bilan o'rganish dastgohlari (spaced repetition, quiz UI) qo'shamiz.

---

## Phase 5'ga o'tish

Phase 5 — O'rganish dastgohlari:
- SM-2 algoritmi (spaced repetition)
- Bugungi navbat (kunlik flashkarta ko'rib chiqish)
- Quiz mode (savol-javob testlari)
- Mind map (tldraw integratsiya)
- Xato daftarchasi
- Statistika va taraqqiyot
