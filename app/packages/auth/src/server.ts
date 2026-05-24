/**
 * Better-Auth server configuration.
 *
 * Providers:
 *   1. Email + password (always on)
 *   2. Google OAuth (enabled when GOOGLE_CLIENT_ID + SECRET are set)
 *
 * Telegram is handled separately via custom OTP flow at /api/auth/telegram/*
 * — see packages/auth/src/telegram.ts.
 *
 * OAuth users:
 *   - Username is auto-generated from email/name and made unique
 *     via a database hook (see `databaseHooks.user.create.before`)
 *   - Google: profile.picture → user.image, profile.email_verified → emailVerified
 *
 * Session expiry: 30 days, refresh after 1 day, cookie cache 5 min.
 */

import { betterAuth } from 'better-auth'
import { emailOTP } from 'better-auth/plugins'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { db, schema, eq } from '@ilmmate/db'
import { user as userTable } from '@ilmmate/db/schema'
import { serverEnv } from '@ilmmate/env/server'
import { sendVerificationOtpEmail } from './email'

/**
 * Generate a unique username for a freshly-created OAuth user.
 *
 * Tries (in order):
 *   1. Email local part (before @)
 *   2. Name slugified
 *   3. user_<random>
 *
 * Each candidate is checked against the DB; if taken, a numeric suffix
 * is appended until a free name is found.
 */
async function generateUniqueUsername(
  email: string | null | undefined,
  name: string | null | undefined,
): Promise<string> {
  const candidates: string[] = []

  if (email) {
    const local = email.split('@')[0]
    if (local) candidates.push(local)
  }
  if (name) {
    const slug = name
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '') // strip combining marks
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
    if (slug && slug.length >= 3) candidates.push(slug)
  }
  candidates.push(`user_${Math.random().toString(36).slice(2, 8)}`)

  for (const base of candidates) {
    // Clamp length and try base, then base2, base3, ... up to 50
    const safe = base.slice(0, 24).replace(/[^a-z0-9_]/g, '') || 'user'
    for (let i = 0; i < 50; i++) {
      const candidate = i === 0 ? safe : `${safe}${i}`
      const existing = await db.query.user.findFirst({
        where: eq(userTable.username, candidate),
        columns: { id: true },
      })
      if (!existing) return candidate
    }
  }
  // Last resort — random
  return `user_${Date.now().toString(36)}`
}

export const auth = betterAuth({
  secret: serverEnv.BETTER_AUTH_SECRET,
  baseURL: serverEnv.BETTER_AUTH_URL,

  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),

  emailAndPassword: {
    enabled: true,
    // Email+password users MUST verify via the 4-digit OTP before they
    // can sign in. (Telegram and Google bypass this — their emails are
    // already trusted / synthesized.)
    requireEmailVerification: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    sendResetPassword: async ({ user, url }) => {
      console.log(`[auth] Password reset link for ${user.email}: ${url}`)
    },
  },

  // After a successful OTP verification, sign the user in automatically
  // so they don't have to re-enter their password.
  emailVerification: {
    autoSignInAfterVerification: true,
  },

  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24, // 1 day
    // Cookie cache disabled: every getSession reads the session row from
    // the DB directly. This keeps our custom Telegram session creation
    // simple — we only need a valid `session_token` cookie, no signed
    // `session_data` cache cookie to keep in sync.
    cookieCache: {
      enabled: false,
    },
  },

  user: {
    additionalFields: {
      username: {
        type: 'string',
        required: false, // OAuth users don't supply username upfront; we generate it
        unique: true,
      },
      primarySubject: {
        type: 'string',
        required: false,
      },
      tier: {
        type: 'string',
        required: false,
        defaultValue: 'free',
      },
    },
  },

  // ─── Database hooks ───
  // Runs BEFORE Better-Auth inserts the user row. OAuth signups don't
  // supply a username (the schema requires one), so we generate a unique
  // one here.
  //
  // We do NOT touch emailVerified — Better-Auth sets it correctly per
  // provider: email/password → false (must verify via OTP), Google →
  // from profile.email_verified. Telegram users are created in
  // telegram.ts with emailVerified handled there.
  databaseHooks: {
    user: {
      create: {
        before: async (createdUser) => {
          // @ts-expect-error — Better-Auth's typed shape lacks our extra fields
          if (createdUser.username) return { data: createdUser }
          const username = await generateUniqueUsername(
            createdUser.email,
            createdUser.name,
          )
          return {
            data: {
              ...createdUser,
              username,
            },
          }
        },
      },
    },
  },

  advanced: {
    crossSubDomainCookies: {
      enabled: !!serverEnv.SESSION_COOKIE_DOMAIN,
      domain: serverEnv.SESSION_COOKIE_DOMAIN,
    },
    defaultCookieAttributes: {
      sameSite: 'lax',
      secure: serverEnv.NODE_ENV === 'production',
      httpOnly: true,
    },
  },

  trustedOrigins: [
    serverEnv.BETTER_AUTH_URL,
    'http://localhost:3000',
    'http://localhost:3001',
  ],

  // ─── Social providers ───
  // Each provider is enabled only if its env vars are present.
  // This means local dev with no Google secret still works (email only).
  socialProviders: {
    ...(serverEnv.GOOGLE_CLIENT_ID && serverEnv.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: serverEnv.GOOGLE_CLIENT_ID,
            clientSecret: serverEnv.GOOGLE_CLIENT_SECRET,
            // Always show the account chooser
            prompt: 'select_account',
            // Request only what we need
            scope: ['openid', 'email', 'profile'],
            // Map Google profile → ilmmate user
            mapProfileToUser: (profile) => ({
              email: profile.email,
              name: profile.name,
              image: profile.picture,
              emailVerified: profile.email_verified ?? false,
            }),
          },
        }
      : {}),
  },

  // ─── Account linking ───
  // Allows a user who signed up with email/password to later sign in with
  // Google (and vice-versa) and have both methods point to ONE user row.
  //
  // Auto-linking requires the existing user's email to be verified. Email
  // /password users become verified after completing the OTP step at
  // signup; Google users are verified via the SSO claim. So by the time
  // any linking happens, the email is already trusted.
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ['google', 'email-password'],
    },
  },

  // ─── Plugins ───
  plugins: [
    // 4-digit email verification OTP. Overrides the default link-based
    // verification so signup uses a code instead. The OTP is emailed via
    // Resend (see ./email.ts).
    emailOTP({
      otpLength: 4,
      expiresIn: 60 * 10, // 10 minutes
      // Use OTP for the email-verification flow (not magic links).
      overrideDefaultEmailVerification: true,
      // Automatically email a code right after email/password signup.
      sendVerificationOnSignUp: true,
      async sendVerificationOTP({ email, otp, type }) {
        // We only use this plugin for email verification at signup.
        if (type === 'email-verification') {
          await sendVerificationOtpEmail({ to: email, otp })
        }
      },
    }),
  ],
})

export type Auth = typeof auth
export type Session = typeof auth.$Infer.Session
