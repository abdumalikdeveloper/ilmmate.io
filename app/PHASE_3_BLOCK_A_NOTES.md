# Phase 3 — Auth & Onboarding (Block A complete)

**Status:** Block A — UI primitives complete. Blocks B (backend) and C (pages) pending.
**Output:** `@ilmmate/ui` updated to v0.2 — 12 new components

---

## What's new in `@ilmmate/ui` v0.2

12 yangi komponent qo'shildi. Hammasi `/_design`'da ko'rinadi (yangi "Phase 3 — auth & onboarding" sektsiyasida).

| Komponent | Tavsif | Asos |
|---|---|---|
| `Label` | Accessible form label | `@radix-ui/react-label` |
| `Checkbox` | Tri-state checkbox (checked / unchecked / indeterminate) | `@radix-ui/react-checkbox` |
| `RadioGroup` + `RadioItem` | Single-choice group | `@radix-ui/react-radio-group` |
| `Select` (+ Trigger, Content, Item, etc.) | Accessible dropdown | `@radix-ui/react-select` |
| `Tabs` (+ List, Trigger, Content) | Tab navigation, 2 variants (pills + underline) | `@radix-ui/react-tabs` |
| `Dialog` (+ Header, Footer, Title, etc.) | Modal with 3 sizes | `@radix-ui/react-dialog` |
| `Toaster` + `toast()` | Toast notifications | `sonner` |
| `Form` + `FormField`/`FormItem`/`FormLabel`/`FormControl`/`FormMessage` | React Hook Form integration | `react-hook-form` + `zod` |
| `AuthCard` + `AuthPage` | Centered card wrapper + atmospheric page background | bizning |
| `Stepper` | Progress indicator, dots/bar/auto modes | bizning |
| `OptionCard` | Large tap-friendly answer cards (VARK) | bizning |
| `PasswordStrength` | Strength bar + criteria checklist | bizning |

---

## New i18n namespaces (`packages/ui/src/i18n/uz.ts`)

- `form.*` — validation error messages
- `password.*` — strength labels and hints
- `auth.signup.*` / `auth.login.*` / `auth.forgot.*` / `auth.oauth.*`
- `stepper.*` — step labels
- `vark.*` — onboarding flow strings
- `dialog.close`
- `toast.*` — semantic labels

---

## New dependencies

Added to `@ilmmate/ui`:
- `@radix-ui/react-{checkbox,dialog,label,radio-group,select,slot,tabs}`
- `@hookform/resolvers` + `react-hook-form` + `zod`
- `sonner` (toast)
- `lucide-react` (icons in form components)

Added to `@ilmmate/config`:
- `tailwindcss-animate` (required for Radix data-state animations)

Added `transpilePackages: ['@ilmmate/ui', '@ilmmate/config']` to both `apps/app` and `apps/web` `next.config.ts`. This tells Next.js to compile workspace packages from TypeScript source.

---

## How to test (yagona muhim qadam)

```bash
# Eski papka ustiga ochish
unzip -o ilmmate-phase3-blockA.zip
cd ilmmate

# Yangi dependencies o'rnatish — bu safar package.json'lar o'zgargani uchun majburiy
pnpm install

pnpm dev --filter @ilmmate/app
# → http://localhost:3001/design
# Scroll qiling pastga — "Phase 3 — auth & onboarding" sektsiyasi
```

Showcase ichida tekshiriladigan narsalar:
1. **Checkbox** — uchta holat: checked, unchecked, indeterminate. Klik bilan toggle.
2. **RadioGroup** — bittadan ko'p tanlash mumkin emas, smooth transition.
3. **Select** — dropdown ochiladi (animatsiya bilan), klik qilingach yopiladi. Klaviatura bilan ham boshqarish mumkin (Arrow, Enter, Escape).
4. **Tabs** — pills va underline variantlar, kontent fade-in bilan almashadi.
5. **Dialog** — 3 ta o'lchamli tugma, modal ochiladi, overlay backdrop blur bilan. Escape yopadi, overlay klik yopadi.
6. **Toast** — 4 ta tugma, har biri turli rangda toast'larni ko'rsatadi. Toast'lar yuqori-o'ngda stack qilinadi, swipe bilan o'chiriladi.
7. **Stepper** — dots (5 qadam) va bar (20 qadam) variantlar. Tugmalar bilan step almashtiring.
8. **OptionCard** — VARK uslubidagi 4 ta variant. Bir nechta tanlash mumkin. Tanlangan card yorqin border + check mark.
9. **PasswordStrength** — input maydoniga parol yozing. 4 darajali bar (zaif → kuchli) + chizilgan checklist.

---

## Files modified/added

**Added (12 components + 1 i18n update):**
- `packages/ui/src/components/label.tsx`
- `packages/ui/src/components/checkbox.tsx`
- `packages/ui/src/components/radio-group.tsx`
- `packages/ui/src/components/select.tsx`
- `packages/ui/src/components/tabs.tsx`
- `packages/ui/src/components/dialog.tsx`
- `packages/ui/src/components/toast.tsx`
- `packages/ui/src/components/form.tsx`
- `packages/ui/src/components/auth-card.tsx`
- `packages/ui/src/components/stepper.tsx`
- `packages/ui/src/components/option-card.tsx`
- `packages/ui/src/components/password-strength.tsx`

**Modified:**
- `packages/ui/src/index.ts` — exports yangilandi
- `packages/ui/src/i18n/uz.ts` — yangi namespaces qo'shildi
- `packages/ui/package.json` — Radix + form deps + bumped to v0.2
- `packages/config/package.json` — tailwindcss-animate qo'shildi
- `packages/config/tailwind.preset.ts` — plugin yoqildi
- `apps/app/next.config.ts` — yangi fayl, transpilePackages
- `apps/web/next.config.ts` — transpilePackages qo'shildi
- `apps/app/app/(internal)/design/page.tsx` — Phase 3 showcase sektsiyasi

---

## Phase 3 status

- ✅ **Block A — UI primitives** (siz ko'rib turgan narsa)
- ⏳ **Block B — Backend** (Drizzle schema, Better-Auth, tRPC procedures)
- ⏳ **Block C — Pages** (signup, login, forgot, VARK onboarding)

Block A'ni ko'rib chiqing, agar dizayn jihatidan biror narsa o'zgartirish kerak bo'lsa, ayting. Tasdiqlangach Block B (backend infrastructure) ga o'tamiz.
