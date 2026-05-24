# Phase 9a — Community (Sessiya 5: Top Contributors + Public Roadmap)

**Status:** Tugatildi. 5-sessiya tugatildi (10 dan).

---

## Qism 1 — Top Contributor reyting

### Mexanika
Yangi reyting turi `/leaderboard` sahifada — **Hissadorlar** tab.

Foydalanuvchining "Contributor score"i:
```
score = sum(saveCount × 5)
      + sum(viewCount × 1)
      + sum(avgStars × ratingCount × 3)
```

`/explore` da material'lar `isPublic=1` bo'lganlari va ratings'lari jamlanadi.

### Backend
- `socialRouter.getTopContributors({limit?})` — public, max 50
- LEFT JOIN material_rating bilan avg star qo'shilgan
- 5 ta column qaytaradi: materialCount, totalSaves, totalViews, avgRating, ratingCount, score

### Frontend
- `/leaderboard` — yangi tab tizimi: "Nur reytingi" / "Hissadorlar"
- Top 3 da meddal (🥇🥈🥉), boshqalarga `#N`
- Avtor link orqali `/u/[username]` ga olib boradi

---

## Qism 2 — Public Roadmap

### Mexanika
1. Foydalanuvchi `/roadmap` da o'z rejasini "Ommaviy qilish" tugmasini bosadi
2. Tavsif yozadi (20-500 belgi)
3. Reja `/roadmaps-public` da paydo bo'ladi
4. Boshqa foydalanuvchi rejani **"qabul qiladi"** (fork) → reja **nusxa** sifatida ularning active roadmap'iga aylantiriladi
5. Asl reja'ning `forkCount` oshadi

### Schema yangilanish (`learning.ts`)
Yangi columns `roadmap` jadvalda:
- `isPublic` (integer 0/1)
- `publishedAt` (timestamp)
- `publicDescription` (text)
- `forkCount` (integer, default 0)
- `originalRoadmapId` (uuid, nullable — fork bo'lsa, source'ga link)

Yangi index: `roadmap_public_idx` (isPublic, publishedAt)

### Backend (roadmap router)
- `publish({roadmapId, description})` — ommaviy qilish, owner only
- `unpublish({roadmapId})`
- `explore({sort: 'recent'|'most-forked', limit?})` — PUBLIC
- `getPublic({roadmapId})` — PUBLIC, plan kontentini ham qaytaradi
- `fork({roadmapId})` — qabul qilib o'z active roadmap'iga aylantirish
  - 1 user'da faqat 1 active roadmap bo'la oladi (validation)
  - O'zini qabul qila olmaydi
- `getActive` endi `isPublic` va `publicDescription` ham qaytaradi

### Frontend
- `/roadmaps-public` — public roadmap'lar ro'yxati (yangi sahifa)
- `/roadmaps-public/[id]` — detail + "Rejani qabul qilish"
- `RoadmapPublishDialog` modal — `/roadmap`'da kichik tugmasi orqali
- `/roadmap` da reja yo'q vaqtda — "Ommaviy rejalarni ko'rish" linki

---

## DB migration

```bash
pnpm --filter @ilmmate/db db:push
```

Yangi:
- 5 ta column `roadmap` jadvalga (ADD COLUMN, xavfsiz)
- 1 ta yangi index

CREATE TABLE yo'q — `y` bosing.

---

## Sinash rejasi

**2 ta akkaunt kerak** (bir incognito).

### Top Contributor
1. Akkaunt A: bir nechta material yarating + kutubxonaga ulashing
2. Akkaunt B (incognito): ularni ochib + saqlang + baholang
3. `/leaderboard` ga keling
4. "Hissadorlar" tab — Akkaunt A birinchi o'rinda
5. Score = 5×saves + 1×views + 3×avgStars×ratingCount

### Public Roadmap
1. Akkaunt A: `/roadmap` da reja yarating (Algebra DTM, 30 kun)
2. Reja sahifasida — "Ommaviy qilish" tugma
3. Tavsif: "DTM tarix-iqtisod imtihoniga 30 kunlik tayyorgarlik"
4. "Ulashish" → toast: "Reja ommaviy qilindi"
5. Akkaunt B (incognito): `/roadmap` da hech qanday reja yo'q
6. Pastda link: "Ommaviy rejalarni ko'rish" — bosing
7. `/roadmaps-public` da A'ning rejasi ko'rinadi
8. Reja kartochkasini bosing → detail
9. "Rejani qabul qilish" → toast: "Reja qabul qilindi! Endi sizniki"
10. `/roadmap` ga avtomatik qaytadi — endi B'ning aktiv rejasi A'niki bilan bir xil

---

## Cheklov / Diqqat

- **Fork progress yo'q** — fork qilingan reja yangi user'da 0 ta kun tugaganligida boshlanadi
- **Author progressi ko'rinmaydi** — public roadmap'da reja tafsiloti bor, lekin kim qancha kun tugatgani yo'q
- **Reja yangilanishi** — A reja'sini o'zgartirsa, B'ning forked nusxasi o'zgarmaydi (snapshot)
- **Fork limit yo'q** — bir reja bir necha marta fork qilinishi mumkin
- **2 ta active roadmap?** — yo'q, har user 1 ta active roadmap'ga ega bo'lishi mumkin

---

## Keyingi sessiya

**Sessiya 6 — Now Studying Status + Streak Musobaqasi:**
- Foydalanuvchi profile'da "Hozir o'rganmoqda" real-time status
- Pomodoro bilan integratsiya
- Streak'larni do'stlar bilan musobaqalash — birgalik (mutual) streak
