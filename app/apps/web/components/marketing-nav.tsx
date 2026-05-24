'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@ilmmate/ui'
import { content } from '@/lib/marketing-content'

/**
 * Marketing nav — scroll-aware.
 *
 * Sahifa tepasida (scroll 0): chegarasiz va soyasiz, hero atmosphere bilan
 *   bir tutash ko'rinadi.
 * Pastga scroll qilingach (>20px): kuchli orqa fon + nozik soya paydo
 *   bo'ladi va navbar aniq ajraladi.
 *
 * Transition: 320ms. Reduced-motion'da ham mavjud — bu durativ, lekin yaxlit.
 */
export function MarketingNav() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.ilmmate.io'
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20)
    }
    onScroll() // initialize on mount in case page loaded scrolled
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav
      className={[
        'fixed inset-x-0 top-0 z-50 h-16 transition-all duration-300',
        scrolled
          ? 'border-b border-border bg-cream/95 backdrop-blur-xl shadow-[0_1px_0_rgba(26,26,15,0.04),0_4px_16px_rgba(26,26,15,0.04)]'
          : 'border-b border-transparent bg-cream/40 backdrop-blur-md',
      ].join(' ')}
    >
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between px-6 md:px-12">
        {/* Logo */}
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 font-display text-[22px] text-green-mid no-underline"
          aria-label="ilmmate bosh sahifasi"
        >
          <span className="brand-dot h-2 w-2 rounded-full bg-orange" aria-hidden />
          ilmmate
        </Link>

        {/* Center links */}
        <ul className="hidden items-center gap-8 md:flex">
          {content.nav.links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="text-sm text-ink-muted no-underline transition-colors hover:text-green-mid"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        {/* CTAs */}
        <div className="flex items-center gap-2 md:gap-3">
          <Link href={`${appUrl}/login`}>
            <Button variant="ghost" size="sm">
              {content.nav.ctaLogin}
            </Button>
          </Link>
          <Link href={`${appUrl}/signup`}>
            <Button size="sm">{content.nav.ctaSignup}</Button>
          </Link>
        </div>
      </div>
    </nav>
  )
}
