import type { ReactNode } from 'react'
import { AuthPage } from '@ilmmate/ui'

/**
 * Layout for /signup, /login, /forgot-password.
 *
 * Wraps everything in AuthPage which provides the atmospheric cream gradient
 * background and centers the AuthCard. Each individual route owns its card.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <AuthPage>{children}</AuthPage>
}
