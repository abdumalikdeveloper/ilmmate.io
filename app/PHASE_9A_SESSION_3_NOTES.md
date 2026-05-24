# Phase 9a — Community (Sessiya 3: Class Codes + Jamoaviy Leaderboard)

**Status:** Tugatildi. 3-sessiya tugatildi (10 dan).

---

## Yangi feature'lar

### 1. Sinf (Class) tizimi
- O'qituvchi yoki sinf rahbari `/classes` ga keladi → "Yangi sinf yaratish"
- Sinf nomi va fanini kiritadi
- **6-belgilik kod** avtomatik yaratiladi (masalan: `ABCDEF`)
- Kod boshqalar bilan ulashiladi

### 2. Kod orqali qo'shilish
2 ta yo'l:
- **Qo'lda:** `/classes` → "Kod bilan qo'shilish" → kod kiritish
- **Avtomatik:** `app.ilmmate.io/c/ABCDEF` link bosadi → avtomatik join

### 3. Jamoaviy leaderboard
Har sinf'da alohida reyting:
- **Hafta** — so'nggi 7 kun Nur (default)
- **Hamma vaqt** — umumiy Nur balance
- Faqat sinf a'zolari bir-birini ko'radi
- Top 3 alohida vizual (oltin/kumush/bronza tas vir)

### 4. Sinf boshqaruvi
- **Egasi:** Kod nusxalash, arxivlash
- **A'zo:** sinfdan chiqish

### 5. Dashboard'da ClassesWidget
- Foydalanuvchi sinfda bo'lsa, dashboard'da ko'rinadi
- 3 ta so'nggi sinf + qolganlar uchun link

---

## Backend o'zgarishlar

### Schema (`social.ts`)
- **`class_room`** — id, code (UNIQUE), name, subject, ownerId, createdAt, archivedAt
- **`class_room_member`** — classId, userId, role ('owner'|'member'), joinedAt

### `classRouter`
- `create({name, subject?})` — kod yaratadi, owner sifatida member qo'shadi
- `join({code})` — idempotent (alreadyMember flag)
- `leave({classId})` — owner chiqa olmaydi
- `listMine()` — protected
- `get({classId})` — sinfning detail, myRole bilan
- `listMembers({classId, limit?})` — faqat a'zolar
- `leaderboard({classId, period: 'weekly'|'alltime'})` — faqat a'zolar
- `archive({classId})` — faqat egasi

### Kod generatsiya
- 6 ta belgi, 32 ta alphabet: `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`
- O, I, 0, 1 chiqarib tashlangan — vizual chalkashishni oldini olish
- 5 ta retry uniqueness uchun

---

## Frontend o'zgarishlar

### Yangi fayllar
```
apps/app/
├── app/(app)/
│   ├── classes/
│   │   ├── page.tsx              [Index: list, create, join forms]
│   │   └── [id]/page.tsx         [Detail + leaderboard]
│   └── c/[code]/page.tsx         [Auto-join link]
└── components/
    └── classes-widget.tsx        [Dashboard widget]
```

### O'zgartirilgan
- `app-header.tsx` — "Sinflar" nav linki
- `dashboard/page.tsx` — ClassesWidget mount

---

## DB migration

```bash
pnpm --filter @ilmmate/db db:push
```

Yangi:
- 2 ta yangi jadval: `class_room`, `class_room_member`
- 5 ta yangi index

Xavfsiz — CREATE TABLE only.

---

## Sinash rejasi

### 1. Sinf yaratish (o'qituvchi)
1. `/classes` ga keling
2. "+ Yangi sinf yaratish" bosing
3. Nom: "11-B sinf · Matematika"
4. Fan: "Algebra"
5. "Yaratish" → toast: "Sinf yaratildi! Kod: XYZK3F"
6. Sinf detail'ga o'tadi → `/classes/[id]`

### 2. Kod ulashish
1. Class detail sahifada — kod tugmasini bosing (yuqori-o'ng) → nusxalanadi
2. Yoki `app.ilmmate.io/c/XYZK3F` link tayyorlang

### 3. Kod bilan qo'shilish
**Sinov uchun 2-akkaunt kerak (incognito browser):**
- `/c/XYZK3F` ga keling — avtomatik join
- Yoki `/classes` → "Kod bilan qo'shilish" → `XYZK3F`

### 4. Leaderboard
1. Sinfda ham a'zo ham o'qituvchi `/classes/[id]` ga kelgan
2. Reyting bo'limida hozir 2 ta a'zo
3. Akkaunt A va B'da har biri Nur to'plang (review, material yarating)
4. "Hafta" tabida tepa-pastga harakatlanish
5. "Hamma vaqt" — umumiy Nur

### 5. Dashboard widget
1. `/dashboard` ga keling
2. ClassesWidget paydo bo'ladi (RoadmapWidget'dan keyin)
3. Yana sinf yaratsangiz — 2 ta ko'rinadi
4. 4-tasini yaratsangiz — "yana 1 ta" yoziladi

### 6. Sinfdan chiqish va arxivlash
1. A'zo: pastdagi "Sinfdan chiqish" → list'dan yo'qoladi
2. Egasi: "Sinfni arxivlash" → list'dan yo'qoladi, foydalanuvchilar `/c/CODE` bilan kira olmaydi (archived)

---

## Cheklov

- **Owner can't leave** — avval boshqa egaga o'tkazish kerak (Phase 11)
- **Class size limit yo'q** — har sinf'da har qancha a'zo bo'lishi mumkin
- **Public roadmap with class?** — kelajak feature
- **Material sharing with class?** — class'dan filter qiluvchi explore endpoint emas (Phase 9c?)
- **Notification when ranked drops** — yo'q

---

## Keyingi sessiya

**Sessiya 4 — Material rating + review:**
- Public material'larga 5 yulduz baho
- Qisqa sharhlar
- Sifatga qarab sort
- Yomon sharhlar uchun moderation queue
