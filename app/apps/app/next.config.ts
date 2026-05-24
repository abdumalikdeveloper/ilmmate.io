import type { NextConfig } from 'next'

/**
 * Dashboard app config.
 *
 * `transpilePackages`: tells Next.js to compile TypeScript/JSX sources from
 * workspace packages. Without this, Next would only accept pre-built JS from
 * node_modules, breaking imports from `@ilmmate/ui` which ships source-only.
 */
const config: NextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    '@ilmmate/ai',
    '@ilmmate/api',
    '@ilmmate/auth',
    '@ilmmate/config',
    '@ilmmate/db',
    '@ilmmate/env',
    '@ilmmate/processing',
    '@ilmmate/storage',
    '@ilmmate/ui',
  ],
  /**
   * Native/CJS packages that shouldn't be bundled by webpack. Both pdf-parse
   * and mammoth have side-effecting top-level code that breaks under
   * Next.js's default ESM bundling.
   */
  serverExternalPackages: ['pdf-parse', 'mammoth'],
}

export default config
