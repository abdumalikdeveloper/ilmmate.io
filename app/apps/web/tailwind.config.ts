import type { Config } from 'tailwindcss'
import { ilmmatePreset } from '@ilmmate/config/tailwind'

const config: Config = {
  presets: [ilmmatePreset as Config],
  content: [
    './app/**/*.{ts,tsx,mdx}',
    './components/**/*.{ts,tsx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
}

export default config
