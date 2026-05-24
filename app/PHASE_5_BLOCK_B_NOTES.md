# Phase 5 Block B — Quiz Mode (Test rejimi)

**Status:** Tugatildi. Foydalanuvchi material'dan AI test yaratib, o'zini sinab ko'rishi mumkin.

---

## Nima qilindi

### AI quiz generator

`packages/ai/src/quiz.ts` — Gemini 2.5 Flash bilan 10 ta multiple-choice savol yaratadi.

System prompt qoidalari:
- Faqat O'zbek tilida (Lotin)
- 4 ta variant, 1 ta to'g'ri
- Noto'g'ri variantlar ham ishonarli
- Har savolga 1-2 jumla izoh
- Qiyinlik darajasi turlicha: 4 oson + 4 o'rta + 2 qiyin

JSON schema:
```typescript
{
  title: string,
  questions: [{
    prompt: string,
    options: [string, string, string, string],
    correctIndex: 0..3,
    explanation: string,
    difficulty: "easy" | "medium" | "hard"
  }]
}
```

### tRPC `quizRouter`

5 ta endpoint:
- **`generate(documentId)`** — AI test yaratadi, DB ga saqlaydi, `quizId` qaytaradi
- **`get(quizId)`** — savollarni oladi (`correctAnswer` strip qilinadi — security)
- **`submit(quizId, answers)`** — javoblarni baholaydi, `quizAttempt` saqlaydi
- **`listForDocument(documentId)`** — material'ning test tarixi
- **`getAttempt(attemptId)`** — eski natijani ko'rish

### Yangi sahifa: `/quiz/[id]`

Quiz UI:
- Savol-savol mode (1 ta savol bir vaqtda, 4 ta variant)
- A/B/C/D harflari bilan
- Tanlangan variant ajralib turadi (yashil border)
- "Oldingi / Keyingi" navigatsiyasi
- Oxirgi savolda — "Yakunlash" tugmasi (faqat barcha javoblar berilsa aktiv)
- Progress bar tepada
- Submit → natija ekrani

### Natija ekrani

3 qismdan iborat:
1. **Score ko'rsatkichi** — katta yozuv `72%` ko'rinishida, ranglar:
   - 80%+ → yashil + "Ajoyib natija!"
   - 50-79% → to'q sariq + "Yaxshi, lekin yana o'rganish kerak"
   - <50% → qizil + "Materialni qaytadan o'qib chiqing"
2. **Tahlil** — har savol uchun accordion:
   - To'g'ri/noto'g'ri belgisi (✓ yashil / ✗ qizil)
   - Bosish → variantlarni va izohni ochadi
   - To'g'ri variant yashil, sizning variant sariq (agar boshqa bo'lsa)
   - AI izohi pastida
3. **Actions** — "Qaytadan urinish" yoki "Kutubxonaga qaytish"

### Material detal'da o'zgarishlar

3 ta tugma endi (Flashkartalar / Aqlli konspekt / **Test**):
- Test tugmasi sariq accent bilan
- Bosgach AI yaratadi → avtomatik `/quiz/[id]` ga olib boradi

Quiz tarixi bo'limi — flashkartalardan keyin:
- Yaratilgan har bir testni ro'yxat ko'rinishida ko'rsatadi
- Sana bilan
- Bosish → o'sha testni boshlash

---

## Texnik qarorlar

### Nima uchun MCQ, open-ended yo'q

Open-ended javoblarni baholash uchun **har submit'da yana AI chaqirish kerak**. Bu:
- Sekinlik (15-30 soniya kutish)
- Xarajat (har submit Gemini quota'dan oladi)
- Noaniqlik (AI ba'zida noto'g'ri baholaydi)

MCQ darrov, ishonchli va bepul. Open-ended kelajakda Pro tier'da bo'lishi mumkin.

### Nima uchun timer yo'q

Boshqa platformalar (Quizlet, Kahoot) doim timer ko'rsatadi. Lekin **bu o'rganish uchun yomon** — talaba shoshib javob beradi, o'ylamaydi.

ilmmate "intellectual companion" sifatida foydalanuvchi rivojlanishini xohlaydi, raqobat emas. Kelajakda "Imtihon rejimi" opsional bo'lishi mumkin.

### Security: correctAnswer strip qilinadi

`quiz.get` endpoint'ida `correctAnswer` JSON'dan olib tashlanadi. Network'da faqat savol va variantlar bor. Aks holda, foydalanuvchi browser dev tools'da to'g'ri javoblarni ko'rishi mumkin edi.

Faqat `submit` natijasida correctIndex foydalanuvchiga uzatiladi (bu kerak — natijani ko'rsatish uchun).

### DB transaction

`generate` mutation `db.transaction()` bilan ishlaydi:
1. `quiz` jadvaliga 1 ta qator
2. `quiz_question` jadvaliga 10 ta qator
Agar 2-bosqich xato bersa, 1-bosqich ham rollback bo'ladi.

---

## Sinash

### Qadamlar

1. Material yuklang yoki mavjudini oching
2. **"Test"** tugmasini bosing (sariq icon)
3. ~10 soniya kutibng — AI 10 ta savol yaratadi
4. Avtomatik `/quiz/[id]` sahifasiga o'tasiz
5. Savollarga javob bering:
   - Variant tanlang → yashil border
   - "Keyingi →" tugmasini bosing
   - Oxirgi savol → "Yakunlash →" tugmasi
6. Natija ekrani:
   - Sizning foiz natijangiz
   - Har savol uchun ✓/✗ belgisi
   - Bosib ochsangiz — to'g'ri javob va izohni ko'rasiz
7. Material'ga qaytsangiz — "Testlar" bo'limida tarix ko'rinadi

### DB tekshirish

```bash
docker exec -it ilmmate_postgres psql -U postgres -d ilmmate -c "SELECT q.title, qa.score_pct, qa.created_at FROM quiz_attempt qa JOIN quiz q ON q.id = qa.quiz_id ORDER BY qa.created_at DESC;"
```

---

## Migration

Yangi DB ustun yo'q (jadvalar Phase 1'da yaratilgan edi). 2 ta indeks qo'shildi:
- `quiz_user_idx` on `(user_id, created_at)`
- `quiz_doc_idx` on `(document_id)`
- `quiz_question_quiz_idx` on `(quiz_id, sort_order)`

Ishga tushirgandan keyin:
```bash
pnpm --filter @ilmmate/db db:push
```

Drizzle savol bersa `y` bosing — indekslar qo'shiladi.

---

## Hozircha ishlamaydigan narsalar

- **Open-ended savollar** — keyinroq
- **Xato daftarchasi** — noto'g'ri javoblarni alohida joyga to'plash (Block D)
- **Quiz timer** — opsional rejim sifatida (kelajakda)
- **Quiz natijalari grafigi** — vaqt bo'yicha statistika (Block D)
- **Custom quiz** — foydalanuvchi savol sonini tanlay olish (kelajakda)

---

## Keyingi qadam: Block C (Mind map) yoki Block D (Notes + Stats)?

Phase 5'da yana 2 ta blok bor:
- **Block C** — Mind map (AI tushunchalar xaritasini Mermaid format'da yaratadi)
- **Block D** — Notes + Statistika (qo'lda izoh, haftalik grafik, streak)

Yoki Phase 5'ni shu yerda to'xtatib, **Phase 6 (Gamification)** yoki **Phase 10 (Production deploy)** ga o'tish mumkin.
