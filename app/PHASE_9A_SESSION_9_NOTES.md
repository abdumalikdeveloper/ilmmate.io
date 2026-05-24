# Phase 9a — Community (Sessiya 9: Study Buddies + DM)

**Status:** Tugatildi. 9-sessiya tugatildi (10 dan).

---

## Qism 1 — Study Buddy Matching

### Mexanika
1. Foydalanuvchi `/buddies` ga keladi
2. **Intent profile** to'ldiradi: maqsad (DTM/IELTS/...), fan, qisqacha bio
3. Boshqa foydalanuvchilar bilan **mos** kelishi hisoblanadi
4. Eng ko'p mos kelganlar ko'rsatiladi

### Matching algoritmi (oddiy)
Har candidate uchun score:
- **+30** — bir xil maqsad (goal)
- **+20** — bir xil fan (case-insensitive)
- **+10** — bir xil daraja (grade)
- **+10** — bir xil shahar (city)
- **+5** — yaqin Nur balance (500 farq ichida)

Top 20 score desc ko'rsatiladi. Score 0 bo'lganlar chiqarib tashlanadi.

### Visualization
- Har card: avatar, ism, maqsad chip, fan chip, bio, score, **reasons** (✓ Bir xil maqsad)
- 2 ta tugma: "Xabar yozish" + "Profilni ko'rish"

---

## Qism 2 — Direct Messages (DM)

### Permission rules
A foydalanuvchi B'ga xabar yuborishi mumkin, agar:
- **Path 1:** Ikkalasi ham aktiv `buddyIntent`'ga ega
- **Path 2:** Mutual follow (A B'ni kuzatadi, B A'ni)
- **VA** hech qaysi bloklanmagan

### Block list
- Foydalanuvchi `block({username})` orqali boshqa kishini bloklab qo'yishi mumkin
- Block — ikki tomonlama: bloklangan kishi ham yozolmaydi

### Polling
- Conversation sahifasida **5 sekund** refetch
- Inbox sahifasida **30 sekund** refetch
- Production'da WebSocket o'rinli (Phase 10+)

### Read receipts
- Recipient sahifani ochsa → barcha unread xabarlar `readAt` qo'yiladi
- Sender'da xabar yonida ✓ (yuborildi) / ✓✓ (o'qildi)

---

## Schema (`social.ts`)

### `buddy_intent`
- userId (PK)
- goal: enum string
- subject (free text)
- bio (max 300)
- isActive (0/1)

### `direct_message`
- fromUserId, toUserId, body
- readAt (NULL = unread)
- createdAt, deletedAt (soft delete)
- Indexes: conversation lookup + inbox lookup

### `dm_block`
- blockerId, blockedId
- UNIQUE pair

---

## Backend `buddyRouter` (12 endpoints)

**Intent:**
- `setIntent({goal, subject?, bio?, isActive?})` — UPSERT
- `clearIntent()`
- `myIntent()`
- `findMatches()` — scored ranking, top 20

**DM:**
- `canDM({username})` — permission check
- `send({toUsername, body})` — checks permission
- `listConversations()` — inbox with unread counts
- `getConversation({withUsername, limit?})`
- `markRead({withUsername})` — mark all unread from partner
- `unreadCount()` — total unread for me

**Block:**
- `block({username})` / `unblock({username})`

---

## DB migration

```bash
pnpm --filter @ilmmate/db db:push
```

Yangi:
- 3 ta yangi jadval: `buddy_intent`, `direct_message`, `dm_block`
- 4 ta yangi index

CREATE TABLE only — xavfsiz.

---

## Sinash rejasi

**2 ta akkaunt kerak** (incognito).

### 1. Buddy intent
1. Akkaunt A: `/buddies` ga keling
2. "Birinchi bo'lib profilingizni to'ldiring" formasi avtomatik chiqadi
3. Maqsad: DTM, Fan: Matematika, Bio: "Algebra va geometriya birga o'qisak"
4. "Saqlash" → toast
5. Sahifa: "Sizning profilingiz" + "Sizga mos odamlar (0)"

### 2. Matching
1. Akkaunt B (incognito): xuddi shu intent (DTM, Matematika)
2. `/buddies` da A ko'rinadi
3. Score: 30 (goal) + 20 (subject) + ... = 50-60
4. ✓ Reasons ko'rinadi: "Bir xil maqsad", "Bir xil fan"

### 3. DM
1. Akkaunt B: A'ning card'ida "Xabar yozish" → `/messages/<A-username>`
2. Pastda input — "Xabar yozing..."
3. Enter bosing → xabar yuboriladi (Shift+Enter — yangi qator)
4. Akkaunt A: `/messages` — yangi suhbat, unread count
5. Suhbatni oching → xabarlar ko'rinadi → A'da xabarlar avtomatik "o'qildi" deb belgilanadi
6. B'da xabar yonida ✓✓ (read)

### 4. Permission
1. Akkaunt A: `/buddies` → "tahrirlash" → "Faol" checkboxni o'chirib qo'ying → Saqlash
2. Akkaunt C (yangi akkaunt, intent yo'q): `/messages/<A-username>` — xabar yozolmaydi
3. UI'da xato: "Xabar yozish uchun ikkalangiz ham buddy izlashda bo'lishingiz yoki bir-biringizni kuzatishingiz kerak"

### 5. Block
- Backend ishlaydi, UI yo'q hozircha (Phase 11)
- Block qilish — `await trpc.buddy.block.mutate({username: 'X'})` orqali

---

## Cheklov / Diqqat

- **Real-time emas** — 5s polling. Production'da Pusher/WebSocket
- **Push notification yo'q** — yangi xabar uchun (Phase 10+)
- **Group chat yo'q** — faqat 1:1 (Phase 11)
- **Edit/delete message** — yo'q (soft delete schema bor, UI yo'q)
- **File sharing** — yo'q (Phase 11)
- **Block UI yo'q** — backend ishlaydi, frontend qo'shilmagan
- **Online presence** — yo'q (Now Studying alohida, ammo DM'da emas)

---

## Keyingi sessiya — OXIRGI 10-sessiya

**Sessiya 10 — Live Study Rooms (WebSocket):**

**Bu eng murakkab.** Vercel'da WebSocket cheklov bor (Edge Functions). Yondashuvlar:

1. **Pusher/Ably** — managed WebSocket service ($)
2. **Polling fallback** — 2-3 sekund refresh (production'da yaxshi emas)
3. **Server-Sent Events (SSE)** — Vercel'da ishlaydi, oddiy real-time

**Mening tavsiyam:** SSE + polling fallback. Vercel-friendly va MVP uchun yetadi.

Lekin bu **vaqt sarflanadigan** sessiya bo'ladi. Tayyormisiz?
