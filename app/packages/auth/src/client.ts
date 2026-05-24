'use client'

/**
 * Better-Auth React client.
 *
 * Provides the hooks/methods used by the UI layer:
 *   - useSession() — reactive session reader
 *   - signIn.email() / signUp.email() — email+password flows
 *   - signOut() — log out
 *   - forgetPassword() / resetPassword() — password recovery
 *
 * The auth client knows its server endpoint from NEXT_PUBLIC_APP_URL.
 * In dev, this defaults to http://localhost:3001 — i.e., the app subdomain.
 */

import { createAuthClient } from 'better-auth/react'
import { emailOTPClient } from 'better-auth/client/plugins'

const baseURL =
  typeof window !== 'undefined'
    ? window.location.origin
    : process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3001'

export const authClient = createAuthClient({
  baseURL,
  plugins: [emailOTPClient()],
})

// Re-export the most-used pieces as bare names for ergonomics.
export const {
  useSession,
  signIn,
  signUp,
  signOut,
  forgetPassword,
  resetPassword,
  emailOtp,
} = authClient
