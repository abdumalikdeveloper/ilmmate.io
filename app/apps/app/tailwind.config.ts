import type { Config } from 'tailwindcss'
import { ilmmatePreset } from '@ilmmate/config/tailwind'

/**
 * Example Tailwind config for an app that consumes @ilmmate/ui.
 * Copy this into your app's root tailwind.config.ts.
 *
 * The preset extends Tailwind's theme with our design tokens (colors, fonts,
 * radius, animations). The `content` array must include both the app's own
 * source files AND `@ilmmate/ui`'s source files so the JIT compiler picks up
 * classes used inside our shared components.
 */
const config: Config = {
  presets: [ilmmatePreset as Config],
  content: [
    './app/**/*.{ts,tsx,mdx}',
    './components/**/*.{ts,tsx}',
    // CRITICAL: include @ilmmate/ui source so classes used in shared
    // components are included in this app's CSS bundle
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
}

export default config
