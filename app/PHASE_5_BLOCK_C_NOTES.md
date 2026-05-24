# Phase 5 Block C — Mind Map (Aqliy xarita)

**Status:** Tugatildi. **Phase 5 to'liq yakunlandi.**

---

## Nima qilindi

### AI mind map generator

`packages/ai/src/mindmap.ts` — Gemini Mermaid `mindmap` sintaksisida xarita yaratadi.

Strukturasi:
```
mindmap
  root((Asosiy mavzu))
    Mavzu 1
      Sub-tushuncha A
      Sub-tushuncha B
    Mavzu 2
      ...
```

Qoidalar:
- 3 daraja: root → asosiy mavzu → sub-tushuncha
- 4-7 ta asosiy mavzu
- Har biri ostida 2-5 ta sub-tushuncha
- Jami 15-30 node (mobile-friendly)
- Sub-tushuncha **kalit so'z** (ta'rif emas)
- Maxsus belgilar yo'q (sintaksisni buzadi)

### tRPC `mindMapRouter`

4 endpoint:
- `generate(documentId)` — AI yaratadi, DB ga saqlaydi
- `get(mindMapId)` — bitta xaritani oladi
- `listForDocument(documentId)` — tarix
- `delete(mindMapId)` — hard delete (soft delete column yo'q schema'da)

### Mermaid Renderer

`apps/app/components/mermaid-renderer.tsx` — Mermaid bilan SVG render qiluvchi client component.

**Texnik tafsilotlar:**
- **Dynamic import** — Mermaid library ~1MB, lazy-load qilinadi
- **SSR yo'q** — Mermaid DOM kerak qiladi, server'da render qilolmaydi
- **Theme** — ilmmate brand ranglar: yellow primary, green-mid border, orange secondary
- **Zoom + Pan** — wheel bilan zoom, drag bilan pan
- **Mobile** — pinch-zoom CSS transform orqali ishlaydi
- **Controls** — yuqori o'ng burchakda +/− va "Asl" tugmalar

### Yangi sahifa: `/mindmap/[id]`

Sodda viewer:
- Sarlavha + "Material'ga qaytish" havolasi
- MermaidRenderer komponenti
- Container 500px balandlik, drag qilinadi

### Material detail yangilanishi

**4-tugma qo'shildi: "Aqliy xarita"** (yashil/STEM accent bilan).

Grid endi `1 → 2 → 4` ustun: mobile'da 1, tablet'da 2, desktop'da 4 ta tugma.

**Yangi bo'lim: "Aqliy xaritalar tarixi"** — Notes bo'limidan oldin, Quiz tarixidan keyin.

---

## Texnik qarorlar

### Nima uchun Mermaid, Reactflow emas?

**Mermaid afzalliklari:**
- AI uchun matn — generatsiyasi oson va ishonchli
- Auto-layout — node pozitsiyalarini AI hisoblamaydi
- Mobile-friendly (responsive SVG)
- Foydalanuvchi nusxa olishi mumkin (Mermaid live editor, GitHub, Notion ham qo'llab-quvvatlaydi)

**Reactflow afzalliklari (keyinroq qo'llasak):**
- Interactive editing (foydalanuvchi node'larni harakatlantirishi mumkin)
- Murakkab layouts (custom positioning)

Phase 7+ da tldraw yoki Reactflow bilan **tahrirlash** rejimi qo'shilishi mumkin. Hozir o'qish-kuzatish uchun Mermaid yetadi.

### Nima uchun client-only render?

Mermaid pure-JS library bo'lib, DOM bilan ishlaydi. SSR'da `window` undefined chiqaradi. `next/dynamic` bilan `ssr: false` qilamiz va Loading state ko'rsatamiz.

Yon afzallik: **bundle splitting** — Mermaid (~1MB) faqat foydalanuvchi mind map sahifasini ochganida yuklanadi, boshqa sahifalarni sekinlashtirmaydi.

### Mermaid theme

Brand ranglarga moslandi:
- Primary (node ranglari): yellow `#FFEF91`
- Border: green-mid `#9AD872`
- Lines: green-mid (bog'lanishlar)
- Secondary: orange `#FFA02E`
- Font: DM Sans

### Zoom + Pan implementation

Mermaid SVG ni `transform: translate() scale()` bilan o'rab olamiz. CSS transform GPU-accelerated — tezroq ishlaydi va smooth.

Drag state — `useRef` (re-render qilmaydi), zoom state — `useState` (UI yangilanishi kerak).

---

## DB migration

Schema o'zgarishlar:
1. `mind_map` jadval — kommentar yangilangan (Mermaid format), 2 ta indeks qo'shildi (`mind_map_user_idx`, `mind_map_doc_idx`)

Ishga tushirgandan keyin:
```bash
pnpm --filter @ilmmate/db db:push
```

Drizzle 2 ta yangi indeks haqida savol beradi — `y` bosing.

---

## Mermaid o'rnatish

`apps/app/package.json` ga qo'shildi:
```json
"mermaid": "^11.4.1"
```

`pnpm install` qilingach avtomatik o'rnatiladi.

---

## Sinash

1. Material'ga kiring (oldingi yuklagan PDF)
2. **"Aqliy xarita"** tugmasini bosing (yashil icon bilan 4-tugma)
3. ~15-20 soniya kuting — Gemini Mermaid yaratadi
4. Avtomatik `/mindmap/[id]` sahifasiga o'tasiz
5. Xarita ko'rinadi:
   - Markazda root node (yellow)
   - Tarmoqlanib asosiy mavzular
   - Har asosiy mavzu ostida sub-tushunchalar
6. **Interactive:**
   - Sichqoncha bilan suring → xarita harakatlanadi
   - G'ildirakni aylantiring → zoom
   - "+" / "−" tugmalari ham ishlaydi
   - "Asl" tugmasi → default ko'rinish
7. Material'ga qaytsangiz — "Aqliy xaritalar" bo'limida tarix

### Agar xato chiqsa

Mermaid render xatosi (sintaksis buzilgan) bo'lsa:
- Yashil "Render xatosi" kartochka chiqadi
- "Mermaid manbaini ko'rsatish" tugmasini bosing
- Manba matnini ko'rishingiz va xato qaerda ekanini ko'rasiz
- "Qaytadan urinib ko'rish" — material detal'ga qaytib, "Aqliy xarita" tugmasini yana bosing

AI ba'zida buzilgan sintaksis yaratishi mumkin (5-10% hollarda). Qayta urinib ko'ring — keyingi marotaba to'g'ri chiqadi.

---

## Phase 5 to'liq yakunlandi

Endi sizda **6 ta dastgoh** bor:

1. ✅ **Flashkartalar** + SM-2 spaced repetition + Bugungi navbat
2. ✅ **Aqlli konspekt** (xulosa)
3. ✅ **Test** (10 ta MCQ + izohli natija)
4. ✅ **Aqliy xarita** (interactive Mermaid mindmap) **YANGI**
5. ✅ **Izohlar** (qo'lda yozish)
6. ✅ **Statistika** + streak (engagement)

To'liq tsikl:
**OLISH** (material yuklash) → **TUSHUNISH** (xulosa + xarita) → **ESLAB QOLISH** (flashkarta + SR) → **TEKSHIRISH** (test) → **IZOHLASH** (notes) → **KUZATISH** (stats + streak)

Bu **AI ta'lim vositalarida noyob kombinatsiya**. ChatGPT, Gemini, Claude'da bu tugallangan tsikl yo'q.

---

## Keyingi qadam

Phase 5 yakunlandi. Endi 3 ta yo'l:

1. **Phase 10** — Production deploy (real foydalanuvchilar)
2. **Phase 6** — Gamification (Nur tizimi)
3. **Polish** — kichik xatolarni tuzatish

**Tavsiya: Phase 10.** Mahsulot tayyor. Real feedback olish vaqti keldi.
