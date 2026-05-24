# Phase 1 — Design System & Shared UI

**Status:** Complete (v0.1)
**Output:** `packages/ui` + `packages/config` + demo page at `/_design`

This document summarizes what shipped in Phase 1 and what to expect when integrating it into your monorepo.

---

## What's in the archive

```
ilmmate/
├── apps/
│   └── app/                    # Skeleton Next.js app (just enough to host the demo)
│       ├── app/
│       │   ├── (internal)/
│       │   │   └── design/
│       │   │       └── page.tsx    # 🎯 The component showcase — visit /design
│       │   ├── page.tsx        # Root page — placeholder w/ link to /design
│       │   ├── globals.css
│       │   └── layout.tsx
│       ├── package.json
│       ├── postcss.config.mjs
│       ├── tailwind.config.ts
│       └── tsconfig.json
├── packages/
│   ├── config/                 # Shared TypeScript, ESLint, Tailwind preset
│   │   ├── eslint.config.mjs
│   │   ├── package.json
│   │   ├── tailwind.preset.ts
│   │   ├── tsconfig.base.json
│   │   └── tsconfig.nextjs.json
│   └── ui/                     # 🎯 The design system
│       ├── src/
│       │   ├── components/     # 10 components
│       │   │   ├── aura-ring.tsx
│       │   │   ├── avatar.tsx
│       │   │   ├── badge.tsx
│       │   │   ├── button.tsx
│       │   │   ├── card.tsx
│       │   │   ├── input.tsx
│       │   │   ├── nur-counter.tsx
│       │   │   ├── rate-limit-banner.tsx
│       │   │   ├── skeleton.tsx
│       │   │   └── sunrise-progress.tsx
│       │   ├── i18n/uz.ts      # All Uzbek strings (single source of truth)
│       │   ├── icons/brand.tsx # 9 symbolic icons
│       │   ├── lib/
│       │   │   ├── aura.ts     # Aura types + helpers
│       │   │   └── cn.ts       # Tailwind class merger
│       │   ├── styles/
│       │   │   ├── index.css
│       │   │   └── tokens.css  # 🎯 Single source of truth for all design tokens
│       │   └── index.ts        # Public API
│       ├── package.json
│       ├── README.md
│       └── tsconfig.json
├── .gitignore
├── .prettierrc.json
├── package.json                # Monorepo root
├── pnpm-workspace.yaml
└── turbo.json
```

---

## To get this running locally

```bash
# From the unzipped directory
pnpm install

# Start the app
pnpm dev --filter @ilmmate/app
# → http://localhost:3001 (root, with a link to the design showcase)
# → http://localhost:3001/design (component showcase)
```

You'll see the full component showcase. Click around — the Nur counter has a "+25 nur" button, the SunriseProgress has 0/25/50/75/100 buttons, the aura picker live-updates the Avatar's ring color.

---

## Decisions reflected in the code

### Token strategy: CSS variables, not Tailwind theme
All colors and tokens live in `packages/ui/src/styles/tokens.css` as CSS variables. The Tailwind preset (`packages/config/tailwind.preset.ts`) maps utility classes to those variables. This means:

- Changing `--color-orange` anywhere in CSS → propagates everywhere
- Runtime theme shifts (Nur brightness tiers) work without rebuilding
- Inline styles can use the same tokens as Tailwind classes
- We're not locked to Tailwind — if we ever migrate, tokens stay valid

### `data-nur` brightness tiers
The `tokens.css` file declares variants under `[data-nur="dim"]`, `[data-nur="bright"]`, `[data-nur="radiant"]`. The app shell will set this attribute on `<body>` based on user state. The shifts are deliberately subtle — readability stays intact, but the user feels the screen warm up as they progress. This is the architectural backbone for the "darkness → light" emotional arc described in `DECISIONS.md`.

### Variant management: CVA
Every component with variants uses `class-variance-authority`. This gives us:
- Compile-time type safety on variant props
- Compound variants (e.g., icon button + size combinations)
- Single source of truth for class strings (no scattered `clsx` calls)

### Forward refs everywhere
All components forward refs. This isn't paranoid — it's required for Radix primitives (which we'll wrap in Phase 2 for Dialog, Tooltip, etc.), for focus management, and for testing libraries.

### Server-component-safe by default
Components without state aren't marked `'use client'`. Only `Button`, `Input`, `Textarea`, `Avatar`, `AuraRing`, `NurCounter`, `SunriseProgress`, and `RateLimitBanner` opt into client rendering. `Card`, `Badge`, `Tag`, `Skeleton`, and all icons can render on the server.

### Uzbek strings centralized
Every user-facing string lives in `packages/ui/src/i18n/uz.ts`. Components import from this file — no inline copy. This means swapping rate-limit messaging from hidden to transparent (per `DECISIONS.md` §0) is a one-file edit.

### `RateLimitBanner` dual-mode
The component takes a `mode: 'hidden' | 'transparent'` prop. App code reads `NEXT_PUBLIC_LIMITS_VISIBLE` once at the root and threads it down. Flipping the platform-wide messaging is a single env var change.

---

## What's NOT in v0.1 (deliberate omissions)

These will be added in Phase 2 when we actually need them:

- **Dialog / Modal** — wait until we have an auth flow that uses them
- **Tooltip** — wait until we have a dashboard with overflow content
- **Toast** — wait until we have async actions that need feedback
- **Select / Combobox** — wait until we have forms with enum fields
- **Tabs** — wait until we have multi-section pages
- **Checkbox / Radio** — wait until we have settings/preferences
- **Sidebar / Topbar** layouts — these are the dashboard shell; build in Phase 4
- **CommandPalette** — nice-to-have, defer to a later phase

Building them now would lock us into APIs we'd revise the moment we tried to use them in a real flow.

---

## Component-by-component review checklist

When you spin up the demo page, here's what to look at and decide:

| Component | What to evaluate |
|---|---|
| **Color tokens** | Are the greens, yellow, and orange the right warmth? The greens come from your existing files; cream and ink are inferred — adjust if too warm/cool. |
| **Typography** | Does Instrument Serif read well at 56px display? Does DM Sans handle Uzbek diacritics correctly (test by visiting the page)? |
| **Button variants** | Are the primary/ghost/quiet/destructive distinctions clear? Is the loading "3 dot" pattern good or should it be a spinner? |
| **AuraRing** | Switch between the 6 aura colors — do they all feel right against cream? IT-blue and Lang-purple are the most likely to feel "off" for an Uzbek student. |
| **NurCounter** | Click +25 / +500 / +5000 — does the animation feel like a reward or like noise? Adjust `duration` in `nur-counter.tsx` if it's too slow/fast. |
| **SunriseProgress (horizon)** | This is the signature visual. Cycle through 0/25/50/75/100 — does the sunrise feel emotional or gimmicky? Adjust `sunRadius`, sky gradient stops in `sunrise-progress.tsx` to taste. |
| **Card variants** | Is "dark-zone" striking enough? Should the interactive hover be more/less dramatic? |
| **RateLimitBanner** | Compare hidden vs transparent — is the hidden copy genuinely friendly or does it feel evasive? |
| **Icons** | Are the 9 brand icons enough or do we need more? They're symbolic-only by constraint, so be sparing. |

---

## How to extend

Adding a component:

1. **Strings first.** Add Uzbek strings to `packages/ui/src/i18n/uz.ts` under a new namespace.
2. **Build the component** in `packages/ui/src/components/<name>.tsx`. Follow the patterns: forwardRef, CVA variants, `cn()` for className merging, import strings from i18n.
3. **Export** from `packages/ui/src/index.ts`.
4. **Demo.** Add a section in `apps/app/app/(internal)/design/page.tsx`. Show every variant.
5. **Visual review.** Run the app, iterate against the demo page.

Changing a token:

- One file: `packages/ui/src/styles/tokens.css`. Everything else propagates.

---

## Known limitations to address in Phase 2+

1. **No bundler config.** The package is "source-only" — apps consume `.ts` files directly via the workspace protocol. This works because Next.js's compiler handles TypeScript and JSX from workspace packages. If we ever publish to npm or need to consume from a non-Next.js context, we'll add `tsup` or similar.

2. **No tests yet.** Component unit tests via Vitest + Testing Library should be added once auth flows are built — that's when component behavior matters more than visual.

3. **No accessibility audit yet.** Components include focus rings, ARIA attributes, and semantic HTML, but a full audit with axe and screen reader testing should happen before launch.

4. **Animation library deferred.** All animations are CSS-only right now. When we add the more complex flows (sunrise on lesson completion full-screen, study room transitions), we may pull in Motion/Framer. Not yet.

---

## What comes next (Phase 2 preview)

Phase 2 = Marketing site `ilmmate.io` — port the existing HTML to Next.js pages using these components. After that, Phase 3 (auth + VARK onboarding) needs Dialog, Toast, and Tabs — those get added then.
