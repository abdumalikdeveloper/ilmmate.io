import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { SunriseIcon } from '../icons/brand'

/**
 * AuthCard — centered card wrapper for sign-in / sign-up / forgot-password.
 *
 * Visual: max-w-md centered card with brand mark + subtle sun glow at the top.
 * The atmospheric cream gradient on the page background gives the auth pages
 * their own visual identity (separate from the marketing site).
 *
 * Composition:
 *   <AuthCard
 *     title="Bepul boshlash"
 *     subtitle="ilmmate hisobini yaratish bir daqiqa oladi"
 *     footer={<p>Hisobingiz bormi? <Link href="/login">Kirish</Link></p>}
 *   >
 *     <Form>...</Form>
 *   </AuthCard>
 */

export interface AuthCardProps extends HTMLAttributes<HTMLDivElement> {
  title: string
  subtitle?: string
  footer?: ReactNode
  /** Hide the sunrise icon at the top (useful for inner steps). */
  hideBrand?: boolean
}

export const AuthCard = forwardRef<HTMLDivElement, AuthCardProps>(function AuthCard(
  { title, subtitle, footer, hideBrand, children, className, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        'mx-auto w-full max-w-md',
        'rounded-[var(--radius)] border border-border bg-surface-card',
        'shadow-[0_24px_60px_rgba(26,26,15,0.06),0_2px_8px_rgba(26,26,15,0.04)]',
        'p-7 sm:p-9',
        className,
      )}
      {...props}
    >
      {/* Brand mark */}
      {!hideBrand ? (
        <div className="mb-6 flex justify-center">
          <span
            aria-hidden
            className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-yellow/40 text-orange"
          >
            <SunriseIcon size={26} />
          </span>
        </div>
      ) : null}

      {/* Header */}
      <header className="text-center">
        <h1 className="font-display text-[28px] leading-tight tracking-tight text-ink">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-2 text-[14px] leading-relaxed text-ink-muted">{subtitle}</p>
        ) : null}
      </header>

      {/* Body */}
      <div className="mt-7">{children}</div>

      {/* Footer (links, switch-mode, etc.) */}
      {footer ? (
        <footer className="mt-6 border-t border-border pt-5 text-center text-[13px] text-ink-muted">
          {footer}
        </footer>
      ) : null}
    </div>
  )
})

/**
 * AuthPage — full-page wrapper providing the atmospheric background.
 *
 * Use as the container for any auth route. Centers AuthCard vertically and
 * horizontally, applies the gradient.
 */
export function AuthPage({ children }: { children: ReactNode }) {
  return (
    <main
      className="flex min-h-screen items-center justify-center px-4 py-12"
      style={{
        background:
          'radial-gradient(ellipse 60% 50% at 50% 30%, rgba(255, 239, 145, 0.30) 0%, transparent 60%), radial-gradient(ellipse 50% 40% at 50% 100%, rgba(154, 216, 114, 0.12) 0%, transparent 70%), var(--color-cream)',
      }}
    >
      {children}
    </main>
  )
}
