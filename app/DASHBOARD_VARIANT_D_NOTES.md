# Dashboard — Variant D (Notion style) + "Javon" rebrand

**Status:** Tugatildi.

---

## Nima qilindi

### 1. Dashboard'ni Variant D'ga ko'chirish

**Eski dashboard tarkibi:**
- TodayQueueWidget (bugungi navbat — alohida widget)
- StreakWidget (streak + 7 kunlik grafik)
- Quick Actions (4 ta disabled tugma)
- VarkResultCard (har doim ko'rsatilgan, hatto VARK qilinmagan bo'lsa ham)
- Coming Soon (6 ta placeholder)

**Yangi dashboard tarkibi (Variant D):**
- Header — Avatar + Salom + NurCounter + "+Yangi material" tugma
- **Continue card** — eng so'nggi ready material, "X ta karta kutmoqda" + 2 tugma ("Takrorlashni boshlash" / "Material'ni ochish")
- **Sizning javon** — yana 4 ta material kartochka (type icon + sarlavha + status)
- **StatsStrip** — minimal, pastda. 2 ta kartochka:
  - Streak count + mini 7 kunlik bar chart
  - "O'zlashtirildi: X / Y" + foiz
- **VARK CTA** — faqat VARK qilinmagan bo'lsa ko'rsatiladi

**Olib tashlandi:** Quick Actions (foydasiz disabled tugmalar), Coming Soon (placeholder noise), eski VarkResultCard (rangli aura, asosiy element)

### 2. "Kutubxona" → "Javon" rebrand

10 ta joyda almashtirildi:
- `AppHeader` navigatsiya
- Marketing site (3 ta joyda)
- Material detail back tugmasi (2 ta)
- Materials sahifa sarlavhasi
- MindMap sahifa back tugmasi
- Quiz sahifa back tugmalari (2 ta)
- Dashboard MaterialsList comment va matnlar

---

## Yangi komponentlar

### `MaterialsList`

`apps/app/components/materials-list.tsx` — dashboard'ning yuragi.

**3 ta holat:**

1. **Empty (0 material):**
   - Dashed border kartochka
   - Sariq circle + "+" belgi
   - "Javoningiz bo'sh" sarlavha
   - Tushuntirish + "Material yuklash" tugma

2. **Continue card (1+ ready material):**
   - Orange border + yellow gradient background
   - "Davom etish" label
   - Material sarlavhasi + "{N} ta karta kutmoqda" (yashil italic'da)
   - Vaqt + manba turi
   - 2 tugma: "Takrorlashni boshlash →" (asosiy, due bo'lsa) + "Material'ni ochish" (outline)

3. **Sizning javon ro'yxati:**
   - Continue card'dan keyin (agar 2+ material bo'lsa)
   - Har material:
     - PDF/DOC/TXT/AUD/VID/IMG icon (yellow background, orange matn)
     - Sarlavha
     - Status + vaqt
     - › arrow

Helperlar:
- `sourceTypeShort()` — type'dan 3 harfli kod
- `sourceTypeLabel()` — to'liq nom
- `statusLabel()` — Uzbekcha holat nomi
- `formatTimeAgo()` — "5 daqiqa oldin", "2 soat oldin", "3 kun oldin"

### `StatsStrip`

`apps/app/components/stats-strip.tsx` — pastdagi minimal statistika.

2 ta kartochka grid'da:

1. **Streak** — katta raqam + "Ketma-ketlik" label + mini 7 kunlik bar chart (yashil/orange today)
2. **O'zlashtirildi** — "X / Y" katta raqam + "O'zlashtirildi" label + yashil italic foiz raqami

**Muhim:** Agar `total === 0` bo'lsa, umuman render qilinmaydi (yangi user uchun ko'rsatish ma'nosiz).

---

## Texnik qarorlar

### Nima uchun `max-w-4xl`, oldin `max-w-6xl` edi?

D variantda kontent vertikal — kartochkalar ro'yxat ko'rinishda. Keng layoutda kartochkalar juda uzun bo'ladi va ko'zga noqulay. 4xl (~896px) o'qish uchun optimal.

### Nima uchun Quick Actions va Coming Soon olib tashlandi?

- **Quick Actions** — 4 ta disabled tugma edi (Flashkarta, Aqliy xarita, Yo'l xaritasi). Endi bu funksiyalar haqiqatan ham ishlaydi va material detail'da qulayroq joylashgan. Dashboard'da takror ko'rsatish foydasiz.
- **Coming Soon** — 6 ta placeholder. Yangi foydalanuvchini chalg'itadi ("nimasi tayyor?"). Foydalanuvchi tayyor mahsulotni ko'rib turishi kerak.

### Nima uchun VARK CTA shartli ko'rsatiladi?

Oldingi `VarkResultCard` har doim aura ranglari bilan katta joy egallar edi — VARK qilingan foydalanuvchi uchun. Lekin **VARK natijasi material detail'da ham ko'rsatiladi** (kelajakda content moslashtirish uchun). Dashboard'da uni har doim ko'rsatish — vizual shovqin.

Endi:
- VARK **qilinmagan** → kichik dashed kartochka CTA bilan
- VARK **qilingan** → umuman ko'rsatilmaydi (foydalanuvchi profile'da ko'rishi mumkin)

### Nima uchun "Javon"?

"Kutubxona" rasmiy, biroz og'ir so'z — kitoblar joylashgan katta xona. **"Javon"** — uy ichidagi shaxsiy kitob shkafi, qisqaroq, intim. Mahsulot **shaxsiy ta'lim makoni** — "Javon" bu metaforaga to'g'riroq mos keladi.

Brand stiliga ham mos: minimalist, ko'p ortiqcha bo'g'ini yo'q, idiomatik o'zbekcha.

---

## Sinash

### Yangi user (yangi akkaunt)

1. Sign up qiling (yangi email bilan)
2. Onboarding + VARK + profile to'ldiring
3. Dashboard'ga keling — **"Javoningiz bo'sh"** empty state ko'rinishi kerak
4. "Material yuklash →" tugmasini bosing — `/materials` ga o'tadi
5. Pastida `StatsStrip` ko'rinmasligi kerak (total = 0)
6. Agar VARK qilinmagan bo'lsa — pastda VARK CTA ko'rinadi

### Mavjud user (kartalar bilan)

1. Dashboard'ga keling
2. **Continue card** ko'rinadi:
   - Orange border bilan
   - Eng so'nggi material sarlavhasi
   - "X ta karta kutmoqda" (agar due cards bor)
   - 2 tugma
3. Pastida **Sizning javon** — qolgan materiallar ro'yxati
4. Pastida **StatsStrip** — streak + mastery
5. VARK qilingan → VARK CTA ko'rinmaydi

### Navigatsiya

1. AppHeader'da "Javon" linki — `/materials` ga olib boradi
2. Material detail'da "← Javonga qaytish" tugmasi
3. Quiz/MindMap sahifalarida ham "Javonga qaytish"

---

## Migration kerakmi?

**Yo'q.** Schema o'zgarmadi. Faqat UI o'zgarishi.

Ishga tushirish:
```bash
cd ~/Desktop
mv ilmmate ilmmate-phase5-c
unzip ~/Downloads/ilmmate-dashboard-variant-D.zip
cp ilmmate-phase5-c/.env.local ilmmate/.env.local

cd ilmmate
ln -s ../../.env.local apps/app/.env.local
docker-compose up -d
pnpm install
pnpm dev --filter @ilmmate/app
```

---

## Keyingi qadam

Dashboard tugatildi. Sizda hozir **to'liq ishlovchi MVP** bor. Tanlovlar:

1. **Phase 10** — Production deploy (tavsiya)
2. **Polish** — kichik xatolarni tuzatish (TL;DR markdown, loading states, mobile menu)
3. **Phase 6** — Nur tizimi (gamification)
4. **Sinab ko'rish** — do'stlarga ko'rsatish, feedback
