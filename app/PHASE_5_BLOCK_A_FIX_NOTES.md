# Phase 5 Block A FIX — "Bugun ishlangan" statistikasi

**Asosiy muammo:** Foydalanuvchi tabriklayman ekranidan keyin qaytsa, "0 ta ishlangan" deb ko'rinardi va kartalar yana paydo bo'lar edi — chunki "Bilmadim" kartalari 1 daqiqada qaytadi (bu SM-2 ning to'g'ri ishlashi). Lekin UX'da bu tushunarsiz edi.

---

## Tuzatishlar

### 1. DB schema — `lastReviewedAt` ustun

`flashcard` jadval'iga yangi maydon qo'shildi:
```typescript
lastReviewedAt: timestamp('last_reviewed_at', { withTimezone: true })
```

Bu — har bir kartaning oxirgi takrorlash vaqti. Indeks ham qo'shildi (`flashcard_user_reviewed_idx`).

### 2. `submitReview` mutation

Endi har baholashda `lastReviewedAt = now` ham saqlanadi.

### 3. `getStats` — yangi qiymatlar

Endi qaytariladi:
- `total` — jami
- `due` — kutilayotgan
- `mastered` — mukammal (interval ≥ 21 kun)
- **`reviewedToday`** — bugun (kunning 00:00 dan keyin) takrorlangan
- **`newCards`** — hali takrorlanmagan yangi kartalar

### 4. Dashboard widget

3 ta holat yangilandi:

**Hammasi tugagan ("Bugun tinch"):**
- Pastida: "Bugun N ta karta ishladingiz · ajoyib!"
- 3 ta statistika: Jami / Mukammal / Bugun ishlangan

**Kartalar bor:**
- Sarlavha tagida: "Bugun N ta karta ishladingiz"
- 4 ta statistika: Jami / Mukammal / Bugun ishlangan / Kutilayotgan

### 5. Today sahifa — "Tabriklayman" ekrani

Endi quyidagilar ko'rsatiladi:
- Katta son: **"N ta karta ko'rib chiqdingiz"**
- Agar "Bilmadim" lar bo'lsa: aniq tushuntirish — *"N ta karta 1 daqiqadan keyin qaytib keladi — bu spaced repetition ishlashi"*
- Hozir kutilayotgan kartalar soni
- Agar kartalar hali bor bo'lsa — **"Davom etish (N) →"** tugmasi (sahifani yangilab boshqattan boshlaydi)
- Hech narsa qolmagan bo'lsa — Bosh sahifaga qaytish

---

## Muhim: DB migration kerak!

Yangi `last_reviewed_at` ustun qo'shildi. Sizning DB'da hali yo'q. Ishga tushirgandan keyin:

```bash
pnpm --filter @ilmmate/db db:push
```

Drizzle savol bersa `y` bosing. Bu ustun yangi bo'lganligi sababli **NULL bilan to'ldiriladi** — eski kartalarga ta'sir qilmaydi.

---

## Sinash

1. Qarz qolgan flashkartalarni ishlang
2. Bittasini "Bilmadim" deng
3. Hammasini tugating
4. "Tabriklayman" ekranida endi quyidagilarni ko'rishingiz kerak:
   - Katta son: "1 ta karta ko'rib chiqdingiz" (yoki nechta)
   - Yashil/sariq box: "X ta karta 1 daqiqadan keyin qaytib keladi"
   - "Davom etish (X)" tugmasi (agar hali kartalar bor bo'lsa)
5. Dashboard'ga qayting → "Bugun N ta karta ishladingiz" ko'rinishi kerak
