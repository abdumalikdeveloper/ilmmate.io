# Phase 9a — Community (Sessiya 4: Material Rating + Review)

**Status:** Tugatildi. 4-sessiya tugatildi (10 dan).

---

## Yangi feature'lar

### 1. 5-yulduzli baho tizimi
- Foydalanuvchi public material'ga 1-5 yulduz beradi
- Ixtiyoriy sharh (max 500 belgi)
- Bir foydalanuvchi bir material'ga **faqat 1 baho** (UNIQUE)
- O'zgartirish va o'chirish mumkin
- O'z materialini baholay olmaydi

### 2. Distribution ko'rsatkichi
Material detail'da:
- Katta avg ko'rsatkich (4.6 ⭐)
- Distribution bar (5★: 80%, 4★: 15%, ...)
- Total baho soni

### 3. Yangi sort option
`/explore` sahifada — **"Eng yuqori baholangan"**

### 4. Sharhlar ro'yxati
- Material detail'da sharhlar ko'rinadi
- Avatar + ism + baho + sana
- Faqat sharh yozganlar ko'rinadi (yulduz bilan baho bergan ko'rinmaydi)

---

## Backend o'zgarishlar

### Schema (`content.ts`)
- **`material_rating`** — userId, documentId, stars (1-5), comment, createdAt, updatedAt
- UNIQUE (userId, documentId)

### `ratingRouter`
- `rate({documentId, stars, comment?})` — UPSERT semantikasi
- `delete({documentId})`
- `getSummary({documentId})` — public — avg, count, distribution
- `getMyRating({documentId})` — protected
- `listForDocument({documentId, limit?})` — public, faqat comment'i borlar

### `library.explore` yangilandi
- LEFT JOIN material_rating
- avgStars, ratingCount qaytaradi
- 'top-rated' sort qo'shildi

---

## Frontend o'zgarishlar

### Yangi
- `components/rating-stars.tsx` — re-usable yulduz komponenti (interactive/readonly)
- `components/rating-section.tsx` — material detail'dagi to'liq section

### Yangilandi
- `/explore/[id]` — RatingSection mount
- `/explore` — sort dropdown'ga "Eng yuqori baholangan"
- `/explore` LibraryCard — yulduz va baho soni ko'rsatadi (agar baho bor bo'lsa)

---

## DB migration

```bash
pnpm --filter @ilmmate/db db:push
```

Yangi:
- 1 ta yangi jadval: `material_rating`
- 2 ta yangi index

`y` bosing — xavfsiz (CREATE TABLE only).

---

## Sinash rejasi

**2 ta akkaunt kerak** (bir incognito).

### 1. Baho yuborish
1. Akkaunt A: material yarating + kutubxonaga ulashing
2. Akkaunt B (incognito): `/explore` → material'ni oching
3. Pastda "Baholar va sharhlar" bo'limi
4. "Baholang" formada 4 yulduz bosing
5. Sharh yozing: "Juda foydali, qaytib o'qib chiqaman"
6. "Yuborish" → toast: "Baho saqlandi"
7. Sahifada **distribution bar** (5 yulduzlik 80% kabi) va sharh ko'rinadi

### 2. O'zgartirish va o'chirish
1. Sahifa yangilanadi → sizning bahongiz form'da to'ldirib chiqadi
2. 5 yulduz bosing → "Yangilash"
3. Yoki "O'chirish" → baho o'chadi

### 3. Sort
1. `/explore` ga keling
2. Sort: "Eng yuqori baholangan"
3. Sizning baholangan material birinchi chiqadi

### 4. Limitatsiya
1. Akkaunt A: o'z material'ni baholashga harakat — "O'zingiznikini baholay olmaysiz" xato

---

## Cheklov / Diqqat

- **Sharh moderation yo'q** — yomon sharhlar uchun MVP'da hali admin tool yo'q
- **Edit history yo'q** — har gal o'zgartirsa, oldingisini bilmaymiz
- **Helpful/unhelpful votes** — kelajak feature
- **Notification** — sizning material'ingiz baholanganda toast yo'q (Phase 9b feed orqali)

---

## Keyingi sessiya

**Sessiya 5 — Top Contributor reyting + Public roadmap:**
- Eng ko'p material ulashgan + eng ko'p saqlangan reytingi
- Roadmap'larni ham public qilish + boshqalar shu rejani qabul qilishi mumkin
