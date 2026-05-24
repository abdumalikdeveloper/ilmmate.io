import { MarketingNav } from '@/components/marketing-nav'
import { MarketingFooter } from '@/components/marketing-footer'
import { Hero } from './(sections)/hero'
import { Ticker } from './(sections)/ticker'
import { Shift } from './(sections)/shift'
import { AI } from './(sections)/ai'
import { Features } from './(sections)/features'
import { Journey } from './(sections)/journey'
import { Social } from './(sections)/social'
import { Sync } from './(sections)/sync'
import { CTA } from './(sections)/cta'

/**
 * ilmmate.io — landing page.
 *
 * Statically rendered at build time. Section flow:
 *
 *   Hero       → frame the promise + interactive thought grid
 *   Ticker     → quick scan of features
 *   Shift      → contrast vs alternatives (dark)
 *   AI         → 🆕 dedicated AI showcase + live activity ticker
 *   Features   → 4-pillar deep dive (with hover-revealed examples)
 *   Journey    → "how it works" 5 steps
 *   Social     → community proof (with live activity feed)
 *   Sync       → data layer credibility (dark)
 *   CTA        → final push to signup
 */
export const dynamic = 'force-static'

export default function HomePage() {
  return (
    <>
      <MarketingNav />
      <main>
        <Hero />
        <Ticker />
        <Shift />
        <AI />
        <Features />
        <Journey />
        <Social />
        <Sync />
        <CTA />
      </main>
      <MarketingFooter />
    </>
  )
}
