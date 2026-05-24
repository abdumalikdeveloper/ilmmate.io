# Phase 4 Block A — Upload + Storage

**Status:** Tugatildi. Foydalanuvchi PDF, DOCX yoki matn yopishtirib material yuklab, kutubxonasida ko'rishi mumkin.

---

## Nima qilindi

### Yangi paket: `packages/storage`

R2 (Cloudflare object storage) bilan ishlash uchun. Funksiyalari:
- `generateObjectKey(userId, filename)` — unique key yaratish (`user_{id}/{nanoid}.pdf` formati)
- `createUploadUrl({ key, contentType })` — presigned PUT URL (5 daqiqa)
- `createDownloadUrl(key)` — presigned GET URL (1 soat)
- `deleteObject(key)` — o'chirish
- `fetchObject(key)` — Buffer sifatida olish (Block B uchun)
- `ALLOWED_FILE_TYPES` — PDF (50 MB), DOCX (25 MB)

### tRPC: `document` router

5 ta procedure:
- `createUploadIntent` — DB row + presigned URL qaytaradi
- `confirmUpload` — yuklashdan keyin status='ready' qiladi
- `createFromText` — matn yopishtirish uchun (R2'siz)
- `list` — foydalanuvchining barcha materiallari
- `get` — bittasi (+ fresh download URL)
- `delete` — soft-delete + R2 obyektni o'chirish

### UI: Upload komponenti

`apps/app/components/upload-dropzone.tsx`:
- Drag-and-drop fayl yuklash (PDF/DOCX)
- "Matn yopishtirish" rejimi (uchburchak tugma)
- Yuklash progress bar
- Fayl turi va hajmini tekshirish

### Sahifalar

- `apps/app/app/(app)/materials/page.tsx` — kutubxona ro'yxati + upload form
- `apps/app/app/(app)/materials/[id]/page.tsx` — material detali (download link, raw text preview)

### Navigatsiya yangilanishi

- `AppHeader` da yangi havolalar: "Bosh sahifa" va "Kutubxona"
- Dashboard'da "Material yuklash" tugmasi endi aktiv (`/materials` ga olib boradi)

---

## Sinash qadamlari

### 1. Tashqi servislarni sozlash

**Cloudflare R2:**
1. https://dash.cloudflare.com → R2 → Create bucket: `ilmmate-uploads-dev`
2. R2 API Tokens → Create:
   - Permission: Object Read & Write
   - Bucket: ilmmate-uploads-dev
3. `.env.local` ga qo'shing:
   ```
   R2_ACCOUNT_ID="..."
   R2_ACCESS_KEY_ID="..."
   R2_SECRET_ACCESS_KEY="..."
   R2_BUCKET_NAME="ilmmate-uploads-dev"
   ```

**Google Gemini (Block C uchun, A'da kerak emas):**
1. https://aistudio.google.com/apikey → Create API Key
2. `.env.local` ga:
   ```
   GOOGLE_AI_API_KEY="AIza..."
   ```

### 2. Loyihani yangilash

```bash
cd ~/Desktop/ilmmate
pnpm install                          # @ilmmate/storage va @aws-sdk paketlarini o'rnatadi
pnpm dev --filter @ilmmate/app
```

Schema o'zgartirilmadi — `db:push` kerak emas.

### 3. Sinov ssenariylari

**A. PDF yuklash (R2 kerak):**
1. Dashboard'da "Material yuklash" → `/materials`
2. PDF faylni dropzone'ga tashlang
3. Progress bar to'lib boradi → "Material yuklandi!" toast
4. `/materials/[id]` sahifasiga o'tadi — fayl ma'lumotlari ko'rinadi
5. "Yangi tabda ochish" linki PDF'ni R2'dan ko'rsatadi

**B. Matn yopishtirish (R2 kerak emas):**
1. `/materials` da "Matn yopishtirish" tugmasini bosing
2. Sarlavha va matn (kamida 20 belgi) yozing
3. "Saqlash" → material yaratiladi
4. Detail sahifada matn previewi ko'rinadi

**C. O'chirish:**
1. Material detail sahifasida "Materialni o'chirish"
2. Confirmation dialog → "OK"
3. `/materials` ga qaytariladi, ro'yxatda yo'q

**D. Kutubxona ko'rinishi:**
1. `/materials` — bir nechta material bo'lsa, hammasi ro'yxatda
2. Har birida: ikon, sarlavha, fayl turi, hajm, yaratilgan vaqt
3. Bosish — detail sahifa

---

## Texnik tafsilotlar

### Two-step upload qanday ishlaydi

Klassik approach: client → Next.js → R2. Lekin bu bizning server CPU'mizni va bandwidth'imizni yondiradi.

Bizning approach: **presigned URL** pattern.
1. Client `createUploadIntent` chaqiradi metadata bilan
2. Server R2'dan vaqtinchalik (5 daqiqa) PUT URL oladi
3. Server bu URL'ni va yangi document ID'ni qaytaradi
4. Client to'g'ridan-to'g'ri R2'ga PUT qiladi (XHR with progress)
5. Tugagach, client `confirmUpload` chaqiradi → status='ready'

Faydasi: Next.js server faqat tRPC so'rovlarini ko'radi. R2 100 MB faylni ham bemalol qabul qiladi.

### Nima uchun tip va hajm tekshiruvi

Ikkala tomonda:
- **Client-side:** UX uchun — foydalanuvchi xato faylni darrov ko'radi
- **Server-side:** Xavfsizlik uchun — yomon niyatli client xato so'rov yuborishi mumkin

`createUploadIntent`'da server hajmni ham tekshiradi va catch qiladi.

---

## Hozircha ishlamaydigan narsalar (Block B/C'da hal qilinadi)

- **Matn olish (text extraction):** PDF/DOCX ichidan matn — Block B
- **AI generation:** "Flashkartalar yaratish" va "Aqlli konspekt" tugmalari hozircha ko'rsatkich placeholder — Block C
- **Processing status:** Material yuklangan zahoti `ready` deb belgilanadi. Aslida Block B'dan keyin `queued → processing → ready` flow bo'ladi.
- **Rate limiting:** Hozir limit yo'q. Block C'da kunlik 10 ta upload limiti qo'shiladi.

---

## Phase 4 keyingi bloklari

**Block B — PDF/DOCX matn olish + chunking** (kelgusi sessiya)
- `pdf-parse` PDF'dan matn olish uchun
- `mammoth` DOCX uchun
- 1000 token bo'laklarga ajratish
- `document.rawText` va `documentChunk` jadvallarini to'ldirish
- Background job pattern (Vercel Queue yoki cron)

**Block C — Gemini AI generation** (kelgusi sessiya)
- `packages/ai` paketi — Gemini client
- Flashkartalar yaratish prompt
- Xulosa yaratish prompt
- AI cache (DB'da)
- Rate limiting: 5 ta generation/kun
- UI'da actions aktivlash

Block A'ni sinab, hammasi yaxshi bo'lsa, Block B'ga o'tamiz.
