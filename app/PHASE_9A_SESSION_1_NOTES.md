# Phase 9a — Community (Sessiya 1: Material Kutubxonasi)

**Status:** Tugatildi.

10 sessiyalik community rejasidan 1-sessiya. Bu **eng asosiy poydevor** —
boshqa community feature'lar shu asosga qo'shiladi.

---

## Material Kutubxonasi (`/explore`)

Foydalanuvchilar o'z materialini ommaviy qila oladi. Boshqa foydalanuvchilar
ularni ko'rib, o'z javoniga qo'shishi mumkin.

### Asosiy mexanika
1. Foydalanuvchi A material yaratadi → "Kutubxonaga ulashish" tugmasi
2. Fan, daraja, tavsifni kiritadi
3. Material `/explore`'da paydo bo'ladi
4. Foydalanuvchi B ko'radi → "Javonga qo'shish" tugmasi
5. **Nusxa yaratiladi** — B'ning SM-2 jadvali, notes, va h.k. o'ziniki bo'ladi
6. A'ning saveCount oshadi

### Schema o'zgarishlar

**`document` jadvalga qo'shildi:**
- `isPublic` (integer) — 0/1
- `publishedAt` (timestamp)
- `subject` (varchar 32) — 22 ta fan kategoriya
- `gradeLevel` (varchar 16) — 5-11 sinf, oliy, umumiy
- `publicDescription` (text)
- `saveCount` (integer) — counter
- `viewCount` (integer) — counter

**Yangi `document_save` jadval:**
- userId, originalDocumentId, copyDocumentId, createdAt
- Tracking — kim qaysi materialni saqlagan

### Backend

**`libraryRouter`** (`packages/api/src/routers/library.ts`):
- `publish({documentId, subject, gradeLevel?, description})` — protected
- `unpublish({documentId})` — protected
- `explore({subject?, gradeLevel?, search?, sort?, limit?})` — **PUBLIC** (no auth)
- `getPublicMeta({documentId})` — **PUBLIC** (no auth), viewCount auto-inkriment
- `save({documentId})` — protected, document + flashcards + summary'ni nusxalaydi
- `subjectStats()` — **PUBLIC**, har fan uchun count

### Frontend
- `/explore` — fan filtri (chap sidebar), qidiruv, sort (eng yangi/ko'p ko'rilgan/ko'p saqlangan)
- `/explore/[id]` — material detail (avtor, stats, "Javonga qo'shish")
- Material detail'da "Kutubxonaga ulashish" tugma
- `PublishDialog` komponent — fan + daraja + tavsif kiritish
- AppHeader'da yangi "Kutubxona" linki

### Cheklov va xavfsizlik
- Faqat `status='ready'` materiallar ulashiladi
- O'zining materialini saqlay olmaydi
- Bir material faqat 1 marta saqlash mumkin (CONFLICT)
- Description min 20, max 500 belgi
- Subject — fixed enum (22 ta)
- Grade level — fixed enum

### Subjects (22 ta)
matematika, fizika, kimyo, biologiya, tarix, geografiya, adabiyot, ona-tili,
ingliz-tili, rus-tili, arab-tili, informatika, iqtisod, huquq, falsafa,
psixologiya, tibbiyot, muhandislik, dtm, ielts, sat, boshqa

---

## DB migration KERAK

```bash
pnpm --filter @ilmmate/db db:push
```

Yangi:
- 7 ta yangi column `document` jadvalda
- 1 ta yangi jadval `document_save`
- 4 ta yangi index

`y` bosing — ALTER COLUMN talab qilmaydi, faqat ADD COLUMN.

---

## Ishga tushirish

```bash
cd ~/Desktop/ilmmate
unzip ~/Downloads/ilmmate-phase9a-library.zip
# (overwrite the previous files)

docker-compose up -d
pnpm install
pnpm --filter @ilmmate/db db:push
pnpm dev --filter @ilmmate/app
```

---

## Sinash rejasi

### 1. Material ulashish (creator side)
1. Material yarating (yoki mavjudni oching)
2. Material detail'da pastda "Kutubxonaga ulashish" tugma
3. Modal ochiladi
4. Fan: Matematika · Daraja: 11-sinf · Tavsif: "DTM tayyorgarlik uchun algebra qoidalari"
5. "Kutubxonaga qo'shish" → toast: "Material kutubxonaga qo'shildi"

### 2. Kutubxonadan ko'rish (consumer side)
1. `/explore` ga keling (AppHeader: Kutubxona)
2. O'zingiz ulashgan material chiqadi
3. Fan filtri: "Matematika" bosing — faqat shu material qoladi
4. Sort: "Eng ko'p saqlangan" → hozircha 0, ammo UI ishlaydi
5. Material kartochkasini bosing → `/explore/[id]`

### 3. Boshqa user sifatida saqlash
1. Yangi browser/incognito ochilsangiz, yangi akkaunt
2. `/explore`'ga keling
3. Material'ni oching → "Javonga qo'shish"
4. ~1 soniya — `/materials/[copyId]` ga olib o'tadi
5. Endi sizning ham javonida shu material bor — lekin SM-2 progress 0

### 4. Material kutubxonadan olib tashlash
1. Avtor sifatida — material detail'da "Kutubxonada · boshqarish"
2. "Kutubxonadan olish" → public emas

---

## Cheklov

- **Hozirgi materiallar barchasi private** by default — siz birinchi sinab ko'rganda ham
- Description **majburiy** — 20 ta belgi minimum
- Saqlangach, copy **butunlay alohida** — avtor o'z material'ini o'zgartirsa, nusxalarga ta'sir qilmaydi
- R2 fayl **bir xil** — bandwidth saqlash uchun. Material o'chirilsa, bu muammo bo'lishi mumkin (TODO Phase 9a-2)

---

## Keyingi sessiya

**Sessiya 2 — Inson kuzatuv (follow system):**
- `user_follow` jadval
- "Kuzatish" tugmasi public profile'da
- Followers/Following ro'yxat
- Activity feed (kuzatgan odamlarning yutuqlari)
