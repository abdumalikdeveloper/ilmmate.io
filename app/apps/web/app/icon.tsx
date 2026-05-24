import { ImageResponse } from 'next/og'

/**
 * App icon — generated at build time, served as favicon.
 *
 * Simple sunrise glyph on cream background. No text. Matches brand.
 * Returns a 32×32 PNG.
 *
 * Next.js automatically wires this up at /favicon.ico when this file is
 * named `icon.tsx` in the app root.
 */

export const size = { width: 32, height: 32 }
export const contentType = 'image/png'

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: '#FFFDF4',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 4v3M5.6 6.6l2.1 2.1M2 13h3M19 13h3M16.3 8.7l2.1-2.1"
            stroke="#468432"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M5 18h14M3 21h18"
            stroke="#468432"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="12" cy="14" r="4" stroke="#468432" strokeWidth="2" />
        </svg>
      </div>
    ),
    size,
  )
}
