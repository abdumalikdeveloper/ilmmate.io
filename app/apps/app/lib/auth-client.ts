/**
 * Convenience re-export — import auth hooks from one place.
 *
 *   import { useSession, signIn, signUp, signOut } from '@/lib/auth-client'
 */

export {
  authClient,
  useSession,
  signIn,
  signUp,
  signOut,
  forgetPassword,
  resetPassword,
  emailOtp,
} from '@ilmmate/auth/client'
