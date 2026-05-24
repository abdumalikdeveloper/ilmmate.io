# Phase 9b — Sidebar Layout Redesign

**Status:** Tugatildi.

## Nima o'zgardi

### Navigation
- Eski **top horizontal nav** olib tashlandi
- Yangi **chap sidebar** (240px, dark `#1A1A0F` — ink rang)
- Yangi **topbar** — sahifa nomi + streak pill + Nur pill
- Mobile: hamburger orqali drawer (chap'dan slide-in + backdrop)

### Brand saqlandi
- Cream background o'zgarmadi
- Instrument Serif sarlavhalar saqlandi
- DM Sans + JetBrains Mono saqlandi
- Inline SVG ikonlar — symbolic, emoji yo'q
- Yashil accent (active state)

### Sidebar tuzilishi
3 ta guruh, 15 ta link — endi hammasi ko'rinadi:

**O'rganish**
- Bosh sahifa, Bugungi navbat, Javon, Yo'l xaritasi, Xatolar daftari, Saqlangan

**Jamiyat**
- Kutubxona, Ommaviy rejalar, Sinflar, Faollik, Reyting

**Hamrohlik**
- Hamrohlar, Xabarlar (unread badge), Streak guruhlari, Musobaqalar

## Yangi/yangilangan fayllar

1. `apps/app/components/app-sidebar.tsx` — yangi
2. `apps/app/components/app-topbar.tsx` — yangi
3. `apps/app/components/app-shell.tsx` — yangilangan (sidebar/topbar wrap)
4. `apps/app/app/(app)/layout.tsx` — user prop AppShell'ga
5. `packages/config/tailwind.preset.ts` — `ink-deep`, `yellow-soft`, `green-dark` alias

## DB migration

**Yo'q.** Sof UI. Faqat:
```bash
pnpm dev --filter @ilmmate/app
```

## Sinash

### Desktop
- `/dashboard` ga keling → chap'da dark sidebar (240px)
- Active link yashil background
- Topbar: sahifa nomi + streak + Nur pill

### Mobile (<1024px)
- Sidebar yashirinadi
- Topbar'da hamburger (≡) ko'rinadi
- Hamburger → sidebar slide-in + backdrop
- Backdrop bosish → yopiladi

### Xabarlar badge
- 2 akkaunt: A → B ga xabar
- B sidebar'da "Xabarlar" yonida narangi "1" badge

## Eski fayllar (qoldi, ishlatilmaydi)

- `apps/app/components/app-header.tsx`
- `apps/app/components/sidebar.tsx` (eski)
- `apps/app/components/topbar.tsx` (eski)

Keyingi sessiya tozalaymiz.

## Brand checklist

✅ Emoji yo'q sidebar'da (SVG ikonlar)
✅ Cream background har joyda
✅ Instrument Serif sarlavhalar
✅ Symbolic minimal
✅ No slogan, no fluff

## Keyin

🔜 Phase 10 — Production deploy
