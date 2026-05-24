# @ilmmate/ui

The shared design system for ilmmate. Every component, icon, and design token
the apps need lives here.

## Install in an app

```bash
pnpm add @ilmmate/ui --filter @ilmmate/app
```

In your app's `tailwind.config.ts`:

```ts
import type { Config } from 'tailwindcss'
import { ilmmatePreset } from '@ilmmate/config/tailwind'

const config: Config = {
  presets: [ilmmatePreset as Config],
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    // Required so shared component classes are JIT-compiled
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
}

export default config
```

In your `globals.css`:

```css
@import '@ilmmate/ui/tokens';
@tailwind base;
@tailwind components;
@tailwind utilities;
```

## Usage

```tsx
import { Button, Card, NurCounter, SunriseProgress, AuraRing } from '@ilmmate/ui'

export function Example() {
  return (
    <Card>
      <NurCounter value={1234} />
      <SunriseProgress value={42} label="Dars davom etmoqda" />
      <Button>Boshlash</Button>
    </Card>
  )
}
```

## What's included (v0.1)

| Component | Notes |
|---|---|
| `Button` | primary / ghost / quiet / destructive / icon; sm/md/lg; loading state |
| `Input` | label, hint, error, password toggle, leading/trailing adornments |
| `Textarea` | label, hint, error, optional character counter |
| `Card` | default / flat / elevated / interactive / dark-zone; semantic sub-components |
| `Badge` | neutral / accent / success / warning / danger / premium / outline |
| `Tag` | static or clickable, with optional remove handler |
| `Avatar` | xs/sm/md/lg/xl with optional `aura` prop |
| `AuraRing` | standalone glowing ring, drives Avatar's aura look |
| `NurCounter` | animated topbar counter with `+N` delta indicator |
| `SunriseProgress` | signature progress component — horizon / linear / minimal modes |
| `Skeleton` + `SkeletonParagraph` | shimmer-animated loading placeholders |
| `RateLimitBanner` | dual-mode (hidden/transparent) limit message |
| Icons | symbolic only — Sunrise, Aura, Spark, Path, Constellation, Card, Book, Telegram, Google |

## Design principles

1. **Symbolic, not literal.** No human imagery. Geometric forms only.
2. **Uzbek-first copy.** All strings live in `src/i18n/uz.ts`. Components never inline text.
3. **CSS variables for theming.** All colors and tokens come from `tokens.css`. No hardcoded colors in components.
4. **Forward refs everywhere.** Components compose with Radix, Tooltip, etc. without prop drilling.
5. **Server-component-safe.** Components without state are not marked `'use client'`. Client components are explicitly opt-in.

## Demo page

Run the app and visit `/_design` to see every component with all variants. This is the working canvas for iteration:

```bash
pnpm dev --filter @ilmmate/app
# → http://localhost:3001/design
```

## Adding a new component

1. Create the file under `src/components/<name>.tsx`
2. Add Uzbek strings to `src/i18n/uz.ts` (no inline copy)
3. Export from `src/index.ts`
4. Add a section in `apps/app/app/(internal)/design/page.tsx`
5. Run the demo page; iterate visually

## Tokens

All tokens live in `src/styles/tokens.css`. To change a brand color globally, change it there once. Tailwind utilities and inline styles both reference the CSS variables — there's no second source of truth.

Aura colors (for the Nur subject-area accent):

| Aura | Subject area | Variable |
|---|---|---|
| `it` | IT va dasturlash | `--color-aura-it` |
| `econ` | Iqtisodiyot | `--color-aura-econ` |
| `lang` | Tillar | `--color-aura-lang` |
| `sci` | Tabiiy fanlar | `--color-aura-sci` |
| `hum` | Gumanitar fanlar | `--color-aura-hum` |
| `math` | Matematika | `--color-aura-math` |

## What's NOT in v0.1 (coming next)

These primitives will be added in Phase 2 (auth flow) when they're first needed:

- `Dialog` / `Modal` (Radix wrapper)
- `Tooltip` (Radix wrapper)
- `Toast` (Sonner wrapper)
- `Select` / `Combobox` (Radix wrappers)
- `Tabs` (Radix wrapper)
- `Checkbox` / `Radio` (Radix wrappers)
- `CommandPalette` (cmdk)
- `Sidebar` / `Topbar` layouts (dashboard shell)

Building them now would be premature — they need to be tested against real auth and dashboard flows to land at the right API.
