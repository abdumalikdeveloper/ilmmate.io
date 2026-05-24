# Phase 2 — Marketing Site (ilmmate.io)

**Status:** v0.3 (second revision after dark-section feedback)
**Output:** `apps/web/` — fully static Next.js 15 marketing site

---

## v0.3 changes (from v0.2)

Product owner review identified 4 issues. All addressed:

| # | Issue | Fix |
|---|---|---|
| 1 | Dark sections (qora fon) yaxshi ko'rinmasdi | **Dark sections butunlay olib tashlandi.** Shift va Sync endi cream/surface fonda. Kontrast tipografika va rang nuansi orqali. |
| 2 | Dark fonga tushganda navbar ko'rinmaydi | **Yo'q endi dark fon yo'q.** Plus: navbar **scroll-aware** qilindi — tepada engil, scroll qilganda kuchli border + soya paydo bo'ladi. |
| 3 | Hero visual g'alati | **Floating dashboard mockup** — telefon ramkasi emas, frame'siz floating window. @ilmmate/ui'dan haqiqiy komponentlar ishlatildi (NurCounter, SunriseProgress, AuraRing, Avatar, Card). Bonus: 2 ta floating peripheral card. |
| 4 | Animatsiya ko'p, bachkana | **Sezilarli kamaytirildi.** "AI hozir" cycling ticker — olib tashlandi. Social live activity — siklik almashish olib tashlandi (statik 4 misol qoldi). Card lift transform — kamaytirildi (faqat shadow + border). Hero stagger — saqlandi (bir marotaba page load). Scroll reveal — saqlandi. |

---

## Section layout (final)

```
Hero          → dashboard mockup + 2 floating cards + hero stagger entrance
Ticker        → infinite scroll (unchanged)
Shift         → cream/surface, side-by-side passive vs active
AI            → 2×2 capability grid, top-accent borders, statik stat boxes
Features      → 4-pillar grid + hover-revealed examples
Journey       → 5-step timeline (scroll-revealed)
Social        → activity feed (statik) + 4 community cards
Sync          → cream, asymmetric header + 4 data cards
CTA           → final push + VARK secondary
```

**Eslatma:** Phase 2 — **endi hech qanday qora fon yo'q.** Hammasi cream (#FFFDF4) yoki surface (#F7F5EC) fonida. Dark mode kelajakda alohida feature sifatida qo'shilishi mumkin.

---

## Run

```bash
unzip ilmmate-phase2-v3.zip
cd ilmmate
pnpm install
pnpm dev --filter @ilmmate/web
# → http://localhost:3000
```

---

## What to verify

1. **Navbar** — sahifa tepasida engil, scroll qilganda border + soya paydo bo'ladi. Hech qachon ko'rinmay qolmaydi.
2. **Hero dashboard mockup** — telefon ramkasi yo'q. Frame'siz floating window. 2 ta peripheral card (yangi nishon, aqliy xarita tayyor). Hover'da elevation oshadi.
3. **Shift section** — cream-on-cream, lekin passive (sokin) va active (yellow-green gradient) o'rtasida aniq farq. Markazida "vs" divider.
4. **AI section** — top-accent border har card'da, statik stat boxes. Animatsiya yo'q.
5. **Social activity feed** — 4 misol statik. Faqat live-dot pulsatsiyasi.
6. **Sync section** — cream, asymmetric header (sarlavha chap, tavsif o'ng). Pastdagi device strip mono shrift bilan.
7. **Reduced animation** — umumiy his: minimalistik, tinch, ammo o'lik emas. Hover'lar saqlanadi, lekin hech narsa muntazam harakatlanmaydi.

---

## Files changed in v0.3

| File | Status |
|---|---|
| `apps/web/components/marketing-nav.tsx` | Rewritten — scroll-aware client component |
| `apps/web/components/hero-visual.tsx` | Rewritten — dashboard mockup (static, server component) |
| `apps/web/app/(sections)/shift.tsx` | Rewritten — cream-on-cream with vs divider |
| `apps/web/app/(sections)/sync.tsx` | Rewritten — cream, asymmetric header |
| `apps/web/app/(sections)/ai.tsx` | Rewritten — no live ticker, static cards |
| `apps/web/app/(sections)/social.tsx` | Rewritten — static activity feed |
| `apps/web/app/(sections)/hero.tsx` | Unchanged (already good) |
| `apps/web/app/(sections)/features.tsx` | Unchanged |
| `apps/web/app/(sections)/journey.tsx` | Unchanged |
| `apps/web/app/(sections)/cta.tsx` | Unchanged |
| `apps/web/app/(sections)/ticker.tsx` | Unchanged |

---

## Animation budget (final)

What MOVES on the site:
- ✅ Brand-dot pulse (orange dot in nav + footer + hero tag) — slow, 2.4s
- ✅ Live-dot blink (green status indicators) — 2s
- ✅ Marquee ticker — slow scroll, hover pauses
- ✅ Hero stagger entrance — once on page load
- ✅ Scroll reveal — once when section enters viewport
- ✅ Hover effects — only on user interaction
- ✅ Navbar scroll transition — once when crossing 20px scroll
- ❌ ~~AI live ticker~~ — removed
- ❌ ~~Social activity cycling~~ — removed
- ❌ ~~Thought-grid random pulse~~ — removed (replaced with dashboard mockup)
- ❌ ~~Card lift transform on hover~~ — kept only shadow change

`prefers-reduced-motion` users see NO animation except the static layout.

---

## What's next

Two options:
1. **Phase 2.5 polish** — mobile nav (hamburger), About page port, refinements based on v0.3 review
2. **Phase 3** — Auth + VARK onboarding (Dialog, Toast, Tabs, RadioGroup, etc.)
