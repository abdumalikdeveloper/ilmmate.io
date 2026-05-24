import type { ReactNode } from 'react'

/**
 * Onboarding layout — atmospheric background with subtle warm glow.
 *
 * Unlike AuthPage, onboarding pages need more vertical room (especially
 * VARK with 20 questions). We center horizontally but leave vertical flow
 * to the individual pages.
 */
export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return (
    <main
      className="min-h-screen px-4 py-8 sm:py-12"
      style={{
        background:
          'radial-gradient(ellipse 70% 50% at 50% 20%, rgba(255, 239, 145, 0.22) 0%, transparent 60%), radial-gradient(ellipse 50% 40% at 50% 100%, rgba(154, 216, 114, 0.10) 0%, transparent 70%), var(--color-cream)',
      }}
    >
      {children}
    </main>
  )
}
