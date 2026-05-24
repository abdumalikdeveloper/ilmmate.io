# Phase 9a — Community (Sessiya 8: Group Challenges)

**Status:** Tugatildi. 8-sessiya tugatildi (10 dan).

---

## Group Challenges — Haftalik Nur musobaqasi

### Mexanika
- Owner musobaqa yaratadi (2-6 kishi, default 7 kun)
- Member'lar kod orqali qo'shiladi
- Owner "Boshlash" → status `active`, vaqt boshlanadi
- Davomiyligida har bir member'ning **musobaqa boshlanganidan keyin to'plagan Nur**'i hisoblanadi
- Tugaganda — eng ko'p Nur to'plagan g'olib + bonus Nur (50-500)

### Status lifecycle
```
pending  → active  → finished
   ↓         ↓
cancelled  (timeout via lazy finalize)
```

### Lazy finalization
Cron job emas — har `get()` chaqirilganda `finalizeIfDue()` ishga tushadi.
Agar `endsAt < now()` va status `active` bo'lsa → status `finished`, g'olib aniqlanadi, bonus Nur yuboriladi.

### Member nuance
- 2 min, 6 max
- Owner avtomatik a'zo
- Active bo'lgach yangi qo'shilib bo'lmaydi (lock)
- Active da chiqib bo'lmaydi (faqat pending'da)
- Owner chiqa olmaydi — cancel/archive qilishi kerak

---

## Schema (`social.ts`)

### `challenge_group`
- code (UNIQUE), name, ownerId
- status: 'pending' | 'active' | 'finished' | 'cancelled'
- startedAt, endsAt (active bo'lgach to'ldiriladi)
- durationDays (default 7)
- winnerId (finished bo'lgach)
- bonusNur (50-500, default 100)

### `challenge_member`
- challengeId, userId, joinedAt
- UNIQUE (challengeId, userId)

---

## Backend `challengeRouter`

- `create({name, durationDays?, bonusNur?})` — owner sifatida member qo'shadi
- `join({code})` — pending bo'lsa, max 6 tekshiriladi
- `leave({challengeId})` — pending'da faqat
- `start({challengeId})` — owner only, min 2 kishi
- `cancel({challengeId})` — owner only, pending'da faqat
- `listMine()` — barcha sezilarli (faol + tugagan)
- `get({challengeId})` — **lazy finalize** + ranking qaytaradi

### `awardNur` qo'shilgan
- Yangi reason: `'challenge_win'`
- Daily cap (200) bypass — milestone'dek
- `overrideAmount` orqali custom bonus (50-500)

---

## Frontend

### `/challenges`
- 2 ta katta tugma: "+ Yangi musobaqa" / "⇲ Kod bilan qo'shilish"
- "Faol" va "O'tgan" sectionlar
- Status indikatori va vaqt qoldig'i

### `/challenges/[id]`
- Status banner (Kutilmoqda / Faol / Tugagan)
- Owner pending vaqtida "Boshlash" tugma (min 2 a'zo)
- Ranking (real-time refetch 30 sekund)
- G'olib banner (🏆 siz / 🎉 boshqasi)
- Top 3 medallar 🥇🥈🥉
- Bekor qilish / chiqish tugmalari

---

## DB migration

```bash
pnpm --filter @ilmmate/db db:push
```

Yangi:
- 2 ta yangi jadval: `challenge_group`, `challenge_member`
- 5 ta yangi index

CREATE TABLE only — xavfsiz.

⚠️ **`packages/api/src/nur.ts` o'zgargan** — `'challenge_win'` reason qo'shildi va daily cap bypass.

---

## Sinash rejasi

**Eng yaxshisi: 2-3 ta akkaunt** (3-tasi yaxshiroq).

### 1. Musobaqa yaratish
1. Akkaunt A: `/challenges` → "+ Yangi musobaqa"
2. Nom: "Test musobaqa", Davomiylik: 1 (qisqartirish), Bonus: 100
3. "Yaratish" → toast: "Musobaqa yaratildi! Kod: ABCDEF"
4. Sahifa: detail'ga o'tadi, status: Kutilmoqda

### 2. Member qo'shilish
1. Akkaunt B: `/challenges` → "Kod bilan qo'shilish" → `ABCDEF`
2. Toast: "qo'shildingiz"
3. Detail'da 2 ta a'zo

### 3. Boshlash
1. Akkaunt A: detail'da "Musobaqani boshlash" tugma faollashdi
2. Bosing → toast: "Musobaqa boshlandi!"
3. Status: Faol, vaqt boshlandi

### 4. Nur to'plash
1. Akkaunt A: bir nechta karta takrorlang (10 Nur)
2. Akkaunt B: ko'proq karta takrorlang (30 Nur)
3. Detail sahifa avtomatik 30s'da yangilanadi yoki F5 bosing
4. Ranking: B birinchi, A ikkinchi

### 5. Tugatish (lazy)
1. **Test uchun:** DB'da `endsAt`'ni qo'lda o'tgan vaqtga o'zgartiring:
   ```sql
   UPDATE challenge_group SET ends_at = NOW() - INTERVAL '1 hour' WHERE code = 'ABCDEF';
   ```
2. Yoki 1 kun kuting (real-life test)
3. Sahifani yangilang → finalize ishga tushadi
4. Status: Tugagan, G'olib banner 🏆 (Akkaunt B uchun)
5. B'ning Nur balansi: +100 (bonus)

### 6. UI sinov
- Bekor qilish (pending vaqtida)
- Chiqish (member, pending vaqtida)
- "Faol" / "O'tgan" sectionlar

---

## Cheklov / Diqqat

- **Real-time emas** — refetch 30 sekund. Production'da WebSocket
- **Cron job yo'q** — lazy finalize: kim sahifa ochsa, shunda yakuniy hisoblanadi
- **Bir vaqtda ko'p musobaqa** — bitta foydalanuvchi bir nechta musobaqada bo'la oladi (cheklov yo'q)
- **Tie breaker yo'q** — ikkita teng natija bo'lsa, kim oldinroq qo'shilgan bo'lsa, u oldinda (deterministic)
- **Bonus daily cap bypass** — challenge_win har qancha bonus bo'lsa-da, daily cap'ga ta'sir qilmaydi
- **Activity feed integratsiyasi yo'q** — g'olib bo'lganlik feed'da chiqmaydi (TODO Phase 9b)

---

## Keyingi sessiya

**Sessiya 9 — Study Buddies (matching):**
- "Men matematika imtihoniga tayyorlanyapman" → sizga 3-5 ta mos odam taklif qilinadi
- Matching algoritmi (fan, daraja, faollik, joylashuv)
- "Salom yuborish" → DM (oddiy chat)
