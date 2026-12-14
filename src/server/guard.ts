import { type AuthUser, getCurrentUser } from './auth'

export async function requireVerifiedStudent(): Promise<
  { ok: true; user: AuthUser } | { ok: false; error: string }
> {
  const user = await getCurrentUser()
  if (!user) {
    return {
      ok: false,
      error: 'Sign in with your @student.uitm.edu.my account to continue.',
    }
  }
  if (user.role === 'banned') {
    return {
      ok: false,
      error: 'Your account has been suspended.',
    }
  }
  if (!user.isVerified) {
    return {
      ok: false,
      error: 'Account email is not verified yet. Complete OTP verification first.',
    }
  }
  if (user.role !== 'student') {
    return {
      ok: false,
      error: 'A verified student account is required for this action.',
    }
  }
  return { ok: true, user }
}
