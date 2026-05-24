import type { Metadata } from 'next'
import { DM_Sans, Instrument_Serif, JetBrains_Mono } from 'next/font/google'
import { Providers } from './providers'
import './globals.css'

/**
 * Fonts loaded via next/font for automatic preconnect, subset extraction,
 * and CSS variable wiring. The variable names match what tokens.css expects.
 */

const dmSans = DM_Sans({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-body',
  display: 'swap',
})

const instrumentSerif = Instrument_Serif({
  subsets: ['latin', 'latin-ext'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.ilmmate.io',
  ),
  title: {
    default: "ilmmate — Ilm yo'lidagi hamrohingiz",
    template: '%s · ilmmate',
  },
  description:
    "AI yordamida materiallaringizdan flashkartalar, xulosalar, testlar va aqliy xaritalar yaratuvchi o'zbek tilidagi ta'lim platformasi.",
  keywords: [
    'ilmmate',
    "o'rganish",
    'AI',
    'flashkartalar',
    'test',
    "o'zbek",
    "ta'lim",
    'spaced repetition',
    'VARK',
  ],
  authors: [{ name: 'ilmmate' }],
  openGraph: {
    type: 'website',
    locale: 'uz_UZ',
    title: 'ilmmate',
    description: "Ilm yo'lidagi hamrohingiz",
    siteName: 'ilmmate',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ilmmate',
    description: "Ilm yo'lidagi hamrohingiz",
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="uz"
      className={`${dmSans.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var c=localStorage.getItem('ilmmate-theme')||'system';var d=c==='dark'||(c==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.setAttribute('data-theme',d?'dark':'light');}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
