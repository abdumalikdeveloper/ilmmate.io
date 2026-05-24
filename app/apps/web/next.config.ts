import type { NextConfig } from 'next'

/**
 * Marketing site config.
 *
 * The landing page is fully static — no SSR, no API routes. We rely on
 * `force-static` in page.tsx and let Vercel/Cloudflare CDN serve from cache.
 *
 * If we ever add a /blog with dynamic content, this stays the same; Next
 * will partial-prerender per-route.
 */
const config: NextConfig = {
  reactStrictMode: true,

  // Transpile workspace packages — they ship TypeScript source, not pre-built JS
  transpilePackages: ['@ilmmate/ui', '@ilmmate/config'],

  // Allow images from any HTTPS source (we don't load remote images on marketing today,
  // but leaving the door open for OG image generation, etc.)
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '**' }],
  },

  // Trailing slash off — cleaner URLs for sharing
  trailingSlash: false,

  // App URL (used for redirects/links) — read from env at runtime
  env: {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.ilmmate.io',
  },
}

export default config
