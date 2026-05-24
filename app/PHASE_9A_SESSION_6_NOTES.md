# Phase 9a — Community (Sessiya 6: Now Studying + Streak Buddies)

**Status:** Tugatildi. 6-sessiya tugatildi (10 dan).

---

## Qism 1 — Now Studying Status

### Mexanika
Foydalanuvchi fokus rejimda ekanini real-time ko'rsatish:
- Pomodoro boshlanganda → backend'ga heartbeat
- Har 5 daqiqada heartbeat refresh
- Profile'da yashil pulsatsion belgisi: "Hozir o'rganmoqda · Pomodoro"
- Feed sahifasida "Hozir o'rganayotganlar" qatori
- Auto-expiry: 30 daqiqadan keyin status yo'qoladi

### Schema (`social.ts`)
- **`study_session`** — userId (PK), activity, subject, startedAt, expiresAt

### Backend `statusRouter`
- `heartbeat({activity, subject?, durationMin?})` — UPSERT, default 30 min expiry
- `clear()` — manual o'chirish
- `getByUsername({username})` — public, faqat hali muddati o'tmagan bo'lsa
- `getActiveCount()` — public, hozir nechta odam aktiv
- `listActiveFollowing()` — protected, kim kuzatadigan'lardan aktivlar

### Frontend integratsiya
- **`pomodoro-timer.tsx`** — `phase='focus'` bo'lganda heartbeat har 5 daqiqa, `idle` da clear
- **Public profile (`/u/[username]`)** — yashil pulsing badge
- **Feed sahifa** — `NowStudyingStrip` (mini chip list)

---

## Qism 2 — Streak Musobaqasi (Streak Buddies)

### Mexanika
2-5 do'st bilan **birgalik streak**:
- Owner guruh yaratadi, 6 belgilik kod oladi
- Do'stlar kod orqali qo'shiladi
- Har kuni hammasi faol bo'lsa → group streak +1
- Bittasi tushib qolsa → group streak **NOLGA** tushadi
- Eng yaxshi (longest) streak alohida saqlanadi

### Schema (`social.ts`)
- **`streak_buddy_group`** — code (UNIQUE), name, ownerId, currentStreak, longestStreak, lastFullDay
- **`streak_buddy_member`** — groupId, userId, joinedAt

### Backend `streakBuddyRouter`
- `create({name})` — owner sifatida member qo'shiladi
- `join({code})` — max 5 member tekshiriladi
- `leave({groupId})` — owner chiqa olmaydi
- `listMine()` — protected
- `get({groupId})` — lazy recompute, bugun kim faol/yo'q
- `archive({groupId})` — faqat owner

### Recompute logic
- Har `get()` chaqirilganda — so'nggi 60 kunlik daily_activity tahlil qilinadi
- Bugun hamma faol bo'lsa, kechagidan boshlab teskari hisob
- Bittangiz bir kun tushsa → group streak shu kun'da to'xtaydi

### Frontend
- `/streak-buddies` — list + create + join forms
- `/streak-buddies/[id]` — detail + member status (bugun faol/kutilmoqda) + streak hero

---

## DB migration

```bash
pnpm --filter @ilmmate/db db:push
```

Yangi:
- 3 ta yangi jadval: `study_session`, `streak_buddy_group`, `streak_buddy_member`
- 4 ta yangi index

CREATE TABLE only — xavfsiz.

---

## Sinash rejasi

**2 ta akkaunt kerak** (incognito browser).

### Now Studying
1. Akkaunt A: o'ng-pastdagi **⏱ Fokus** tugma → "Boshlash"
2. Pomodoro 25 daqiqaga ishga tushadi
3. Akkaunt B (incognito): `/u/<A-username>` profile'iga keling
4. Yashil pulsing badge: "Hozir o'rganmoqda · Pomodoro"
5. Yoki agar B A'ni kuzatadigan bo'lsa: `/feed` → "Hozir o'rganayotganlar" qatorida A ko'rinadi
6. A: Pomodoro'ni "Reset (↺)" → status o'chadi

### Streak Buddies
1. Akkaunt A: `/streak-buddies` → "+ Yangi guruh" → "Sinfdoshlar · Algebra"
2. Kod yaratiladi (masalan `XYZK3F`)
3. Akkaunt B: `/streak-buddies` → "Kod bilan qo'shilish" → `XYZK3F`
4. A va B ikkalasi sahifaga keling — guruh detail'da:
   - 🔥 0 streak (yangi)
   - "Bugun 2/2 faol" (agar ikkangiz ham bugun review qilgan bo'lsangiz)
   - Yoki "Bugun 1/2" (agar bittangiz pasiv bo'lsa)
5. Ikkalangiz ham bugun karta takrorlasangiz — `/streak-buddies/[id]` sahifasini yangilang → 🔥 1
6. Ertaga ikkangiz ham qaytib kelmasangiz — 🔥 ga tushadi

### Eslatma
Streak recompute **faqat sahifa ochilganda** bo'ladi. Production'da cron job kerak. MVP uchun yetadi.

---

## Cheklov / Diqqat

- **5 dan ortiq member yo'q** — kichik guruhlar uchun mas'uliyat ko'p
- **Owner can't leave** — guruhni archive qilish kerak
- **Streak grace period** — bugun barchasi yetib bormagan bo'lsa, kechadan boshlab hisoblanadi (24 soat grace)
- **Notification yo'q** — kim bugun pasiv ekanligi haqida xabar yuborilmaydi (Phase 9b email)
- **Status expiry 30 daqiqa** — pomodoro 25 + 5 break = 30 daq

---

## Keyingi sessiya

**Sessiya 7 — Material sharh va savol:**
- Material ostida "Savol bering" + javoblar (Stack Overflow uslubi)
- Upvote/downvote
- Eng yaxshi javob
- Moderation queue (yomon sharhlar uchun)
