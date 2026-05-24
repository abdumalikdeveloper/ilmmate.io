# Phase 9a — Community (Sessiya 7: Material Q&A)

**Status:** Tugatildi. 7-sessiya tugatildi (10 dan).

---

## Material Q&A — Stack Overflow uslubida

### Mexanika
- Foydalanuvchi `/explore/[id]` da pastda "Savol va javoblar" bo'limini ko'radi
- "Savol bering" tugmasi — 10-2000 belgi matn
- Boshqalar javob bera oladi (5-3000 belgi)
- **Upvote / Downvote** har savol va javob uchun
- Savol egasi bironta javobni **"Qabul qilingan"** (accepted) deb belgilashi mumkin
- Bir javob qabul qilingach, yashil ramka + "✓ Qabul qilingan" yorlig'i bilan ko'rsatiladi

### Mulohaza tartibi
- Savollar — `voteCount desc, createdAt desc`
- Javoblar — `voteCount desc, createdAt desc`
- Accepted javob alohida vizual urg'u oladi (lekin pozitsiyada birinchi bo'lmaydi — vote orqali joylashadi)

### Vote toggle
- Bir marta upvote → +1
- Yana upvote → 0 (toggle off)
- Downvote bosish → -2 delta (upvote'dan downvote'ga o'tish)
- O'z savolingiz/javobingizga ovoz bera olmaysiz

---

## Schema (`content.ts`)

### `material_question`
- documentId, userId, body
- answerCount (denormalized)
- voteCount
- acceptedAnswerId (nullable)
- createdAt, deletedAt (soft delete)

### `material_answer`
- questionId, userId, body
- voteCount
- createdAt, deletedAt

### `qa_vote`
- userId, targetType ('question' | 'answer'), targetId, value (1 | -1)
- UNIQUE (userId, targetType, targetId)

---

## Backend `qaRouter`

- `askQuestion({documentId, body})` — public document tekshiriladi
- `listQuestions({documentId})` — PUBLIC
- `getQuestion({questionId})` — PUBLIC, javoblar bilan
- `deleteQuestion({questionId})` — soft delete, faqat egasi
- `answer({questionId, body})` — answerCount inkriment
- `deleteAnswer({answerId})` — soft delete, answerCount dekriment
- `acceptAnswer({questionId, answerId | null})` — faqat savol egasi
- `vote({targetType, targetId, value: 1|-1})` — toggle logic, voteCount yangilash
- `myVotes({documentId})` — mening ovozlarim (UI uchun)

---

## Frontend `qa-section.tsx`

### Hammasi bitta komponentda
- `QASection` — top-level, list + ask form
- `QuestionCard` — collapsed/expanded toggle
- `QuestionThread` — expanded'da javoblar + answer form
- `AnswerCard` — vote widget + accept tugmasi
- `VoteWidget` — ▲ ▼ + count, toggle

### Asosiy tugmalar va kolaylik
- "Savol bering" — collapsed dashed button → klikladi → forma
- "Javob bering" — savol expanded bo'lgach, dashed button
- Click anywhere on question row → expand/collapse

---

## DB migration

```bash
pnpm --filter @ilmmate/db db:push
```

Yangi:
- 3 ta yangi jadval: `material_question`, `material_answer`, `qa_vote`
- 6 ta yangi index

CREATE TABLE only — xavfsiz.

---

## Sinash rejasi

**2 ta akkaunt kerak** (incognito).

### 1. Savol berish
1. Akkaunt A: material yarating + kutubxonaga ulashing
2. Akkaunt B: `/explore` → material'ni oching
3. Pastda — "Savol va javoblar" bo'limi
4. "+ Savol bering" → matn yozing → "Yuborish"
5. Savol kartochkada paydo bo'ladi (0 javob, 0 ovoz)

### 2. Javob berish
1. Akkaunt A (boshqa user): savolni oching (▸ bosing)
2. "+ Javob bering" → yozing → "Yuborish"
3. Javob paydo bo'ladi

### 3. Ovoz berish
1. Akkaunt B: A'ning javobiga ▲ bosing → +1
2. ▲ qaytaring → 0 (toggle off)
3. ▼ → -1 (downvote)
4. ▲ → -1 dan +1 ga (delta +2)
5. O'z javobingizga ovoz bera olmaysiz — disabled

### 4. Accept answer
1. Akkaunt B (savol egasi): A'ning javobida "qabul qilish" tugma
2. Yashil border + "✓ Qabul qilingan" yorlig'i
3. Yana bosing → unaccept

### 5. Soft delete
1. O'z savolingizni o'chirish (delete endpoint — UI yo'q hozircha) — backend ishlaydi
2. Soft delete: savol `deletedAt` qo'yiladi, query'da chiqmaydi

---

## Cheklov / Diqqat

- **No edit yet** — savol/javobni o'zgartirish yo'q (Phase 11)
- **No reply chains** — javobga javob yo'q (faqat tekis tartib)
- **No notifications** — kim sizga javob berdi haqida xabar yo'q (Phase 9b email)
- **No moderation** — yomon kontentni report qilish yo'q (Phase 9b)
- **Markdown javob ichida** — answer'da MarkdownText, lekin question'da oddiy matn

---

## Keyingi sessiya

**Sessiya 8 — Group Challenges:**
- Foydalanuvchi 3-6 do'st taklif qiladi
- "Bu hafta kim ko'p Nur to'plashga harakat"
- 1 haftalik avtomatik musobaqa
- Yutuq: bonus Nur + maxsus badge
