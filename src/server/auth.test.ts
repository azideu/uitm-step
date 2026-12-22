import { eq } from 'drizzle-orm'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import * as schema from '../db/schema'
import {
  createCookieJar,
  createInMemoryTestDb,
  mockCreateServerFn,
} from '../test/testServerEnv'

const cookieJar = createCookieJar()
let testDbHandle: Awaited<ReturnType<typeof createInMemoryTestDb>>

vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => mockCreateServerFn(),
}))

vi.mock('@tanstack/react-start/server', () => ({
  getCookie: (name: string) => cookieJar.getCookie(name),
  setCookie: (name: string, value: string) => cookieJar.setCookie(name, value),
  deleteCookie: (name: string) => cookieJar.deleteCookie(name),
  getRequestIP: () => '127.0.0.1',
}))

vi.mock('../db', () => ({
  getDb: async () => testDbHandle.db,
  schema,
}))

import {
  completeCampusSelection,
  getAuthConfig,
  getCurrentUser,
  getPendingVerification,
  googleAuthStudent,
  loginStudent,
  logoutStudent,
  registerStudent,
  requestPasswordReset,
  resendStudentOtp,
  resetStudentPassword,
  verifyStudentOtp,
} from './auth'
import { resetRateLimits } from './rateLimit'

const ORIGINAL_GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID
const ORIGINAL_SESSION_SECRET = process.env.SESSION_SECRET
const ORIGINAL_NODE_ENV = process.env.NODE_ENV
const ORIGINAL_ALLOW_DEV_OTP = process.env.ALLOW_DEV_OTP

function mockGoogleTokenInfo(payload: Record<string, unknown>, status = 200) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
    new Response(JSON.stringify(payload), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

describe('server/auth', () => {
  beforeAll(async () => {
    testDbHandle = await createInMemoryTestDb({ seed: false })
  })

  afterAll(async () => {
    await testDbHandle.close()
  })

  beforeEach(() => {
    cookieJar.clear()
    resetRateLimits()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    if (ORIGINAL_GOOGLE_CLIENT_ID === undefined) {
      delete process.env.GOOGLE_CLIENT_ID
    } else {
      process.env.GOOGLE_CLIENT_ID = ORIGINAL_GOOGLE_CLIENT_ID
    }
    if (ORIGINAL_SESSION_SECRET === undefined) {
      delete process.env.SESSION_SECRET
    } else {
      process.env.SESSION_SECRET = ORIGINAL_SESSION_SECRET
    }
    if (ORIGINAL_NODE_ENV === undefined) {
      delete process.env.NODE_ENV
    } else {
      process.env.NODE_ENV = ORIGINAL_NODE_ENV
    }
    if (ORIGINAL_ALLOW_DEV_OTP === undefined) {
      delete process.env.ALLOW_DEV_OTP
    } else {
      process.env.ALLOW_DEV_OTP = ORIGINAL_ALLOW_DEV_OTP
    }
  })

  it('rejects non-UiTM student emails during registration', async () => {
    const res = await registerStudent({
      data: {
        email: 'user@gmail.com',
        name: 'External User',
        password: 'password123',
        campus: 'UiTM Kampus Shah Alam',
      },
    })
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toMatch(/@student\.uitm\.edu\.my/i)
  })

  it('registers a student, supports OTP resume/resend, verifies OTP, and supports logout/login', async () => {
    const reg = await registerStudent({
      data: {
        email: '2024999001@student.uitm.edu.my',
        name: 'Nadia Hakim',
        password: 'secretpassword',
        campus: 'UiTM Kampus Shah Alam',
      },
    })
    expect(reg.ok).toBe(true)
    if (!reg.ok || !reg.devOtp) return
    expect(reg.devOtp).toMatch(/^\d{6}$/)

    // Pending verification cookie should expose the pending email and dev OTP
    const pendingAfterReg = await getPendingVerification()
    expect(pendingAfterReg).toEqual({
      email: '2024999001@student.uitm.edu.my',
      devOtp: reg.devOtp,
    })

    // Unverified login should fail before OTP verification and preserve OTP resume state
    cookieJar.clear()
    const unverifiedLogin = await loginStudent({
      data: {
        email: '2024999001@student.uitm.edu.my',
        password: 'secretpassword',
      },
    })
    expect(unverifiedLogin.ok).toBe(false)
    if (!unverifiedLogin.ok) {
      expect('needsVerification' in unverifiedLogin && unverifiedLogin.needsVerification).toBe(true)
    }

    const pendingAfterLogin = await getPendingVerification()
    expect(pendingAfterLogin.email).toBe('2024999001@student.uitm.edu.my')
    expect(pendingAfterLogin.devOtp).toMatch(/^\d{6}$/)

    // Resend rotates OTP code and works for verification
    const resent = await resendStudentOtp({
      data: { email: reg.email },
    })
    expect(resent.ok).toBe(true)
    if (!resent.ok || !resent.devOtp) return
    expect(resent.devOtp).toMatch(/^\d{6}$/)

    // Wrong OTP should fail
    const badOtp = await verifyStudentOtp({
      data: { email: reg.email, otp: '000000' },
    })
    expect(badOtp.ok).toBe(false)

    // Correct OTP verifies user, clears pending cookie, and sets session cookie
    const verified = await verifyStudentOtp({
      data: { email: reg.email, otp: resent.devOtp },
    })
    expect(verified.ok).toBe(true)
    expect(await getPendingVerification()).toEqual({ email: null, devOtp: null })

    // Resend returns neutral response (anti-enumeration) without issuing a devOtp for already-verified accounts
    const resendVerified = await resendStudentOtp({
      data: { email: reg.email },
    })
    expect(resendVerified.ok).toBe(true)
    if (resendVerified.ok) {
      expect(resendVerified.devOtp).toBeUndefined()
    }

    const me = await getCurrentUser()
    expect(me).not.toBeNull()
    expect(me?.studentId).toBe('2024999001')
    expect(me?.isVerified).toBe(true)
    expect(me?.campus).toBe('UiTM Shah Alam')

    // Rejects unknown campus strings
    const invalidCampus = await completeCampusSelection({
      data: { campus: 'Hogwarts Campus' },
    })
    expect(invalidCampus.ok).toBe(false)

    // Campus update works while signed in and canonicalizes aliases
    const campusRes = await completeCampusSelection({
      data: { campus: 'UiTM Kampus Puncak Alam' },
    })
    expect(campusRes.ok).toBe(true)
    const updatedMe = await getCurrentUser()
    expect(updatedMe?.campus).toBe('UiTM Kampus Puncak Alam')

    // Logout clears session cookie
    await logoutStudent()
    expect(await getCurrentUser()).toBeNull()

    // Wrong password fails login
    const badPw = await loginStudent({
      data: {
        email: '2024999001@student.uitm.edu.my',
        password: 'wrongpassword',
      },
    })
    expect(badPw.ok).toBe(false)

    // Correct password logs back in
    const okLogin = await loginStudent({
      data: {
        email: '2024999001@student.uitm.edu.my',
        password: 'secretpassword',
      },
    })
    expect(okLogin.ok).toBe(true)
    expect((await getCurrentUser())?.email).toBe(
      '2024999001@student.uitm.edu.my',
    )
  })

  it('rejects duplicate email registration and routes banned users into a suspended session', async () => {
    const dup = await registerStudent({
      data: {
        email: '2024999001@student.uitm.edu.my',
        name: 'Duplicate Student',
        password: 'password123',
        campus: 'UiTM Kampus Shah Alam',
      },
    })
    expect(dup.ok).toBe(false)

    // Ban the user and verify login still establishes a session marked 'banned' for /banned appeal access
    await testDbHandle.db
      .update(schema.users)
      .set({ role: 'banned' })
      .where(eq(schema.users.email, '2024999001@student.uitm.edu.my'))

    const bannedLogin = await loginStudent({
      data: {
        email: '2024999001@student.uitm.edu.my',
        password: 'secretpassword',
      },
    })
    expect(bannedLogin.ok).toBe(true)
    if (bannedLogin.ok) {
      expect(bannedLogin.user.role).toBe('banned')
    }
    const me = await getCurrentUser()
    expect(me?.role).toBe('banned')
  })

  it('exposes googleClientId in getAuthConfig only when configured', async () => {
    delete process.env.GOOGLE_CLIENT_ID
    expect(await getAuthConfig()).toEqual({ googleClientId: null })

    process.env.GOOGLE_CLIENT_ID = '  test-client-id.apps.googleusercontent.com  '
    expect(await getAuthConfig()).toEqual({
      googleClientId: 'test-client-id.apps.googleusercontent.com',
    })
  })

  it('validates Google ID tokens and rejects unconfigured, invalid, expired, or non-UiTM tokens', async () => {
    delete process.env.GOOGLE_CLIENT_ID
    const unconfigured = await googleAuthStudent({
      data: { idToken: 'valid-looking-token-12345' },
    })
    expect(unconfigured.ok).toBe(false)

    process.env.GOOGLE_CLIENT_ID = 'uitm-step-client.apps.googleusercontent.com'
    const futureExp = String(Math.floor(Date.now() / 1000) + 3600)

    // Tokeninfo returns HTTP 400
    mockGoogleTokenInfo({ error: 'invalid_token' }, 400)
    expect(
      (await googleAuthStudent({ data: { idToken: 'bad-token-123456' } })).ok,
    ).toBe(false)

    // Audience mismatch
    mockGoogleTokenInfo({
      aud: 'other-client.apps.googleusercontent.com',
      email: '2024888001@student.uitm.edu.my',
      email_verified: 'true',
      iss: 'https://accounts.google.com',
      exp: futureExp,
    })
    expect(
      (await googleAuthStudent({ data: { idToken: 'wrong-aud-token-123' } })).ok,
    ).toBe(false)

    // Unverified email claim
    mockGoogleTokenInfo({
      aud: 'uitm-step-client.apps.googleusercontent.com',
      email: '2024888001@student.uitm.edu.my',
      email_verified: 'false',
      iss: 'https://accounts.google.com',
      exp: futureExp,
    })
    expect(
      (await googleAuthStudent({ data: { idToken: 'unverified-email-123' } })).ok,
    ).toBe(false)

    // Expired token
    mockGoogleTokenInfo({
      aud: 'uitm-step-client.apps.googleusercontent.com',
      email: '2024888001@student.uitm.edu.my',
      email_verified: 'true',
      iss: 'https://accounts.google.com',
      exp: String(Math.floor(Date.now() / 1000) - 60),
    })
    expect(
      (await googleAuthStudent({ data: { idToken: 'expired-token-1234' } })).ok,
    ).toBe(false)

    // Non-UiTM email domain
    mockGoogleTokenInfo({
      aud: 'uitm-step-client.apps.googleusercontent.com',
      email: 'outsider@gmail.com',
      email_verified: 'true',
      iss: 'https://accounts.google.com',
      exp: futureExp,
    })
    const nonUitm = await googleAuthStudent({
      data: { idToken: 'gmail-token-123456' },
    })
    expect(nonUitm.ok).toBe(false)
    if (!nonUitm.ok) {
      expect(nonUitm.error).toMatch(/@student\.uitm\.edu\.my/i)
    }
  })

  it('provisions new Google students into campus selection, auto-verifies pending password users, and preserves banned state', async () => {
    process.env.GOOGLE_CLIENT_ID = 'uitm-step-client.apps.googleusercontent.com'
    const futureExp = String(Math.floor(Date.now() / 1000) + 3600)

    // 1. New Google student -> created verified with empty campus & needsCampus: true
    mockGoogleTokenInfo({
      aud: 'uitm-step-client.apps.googleusercontent.com',
      email: '2024777001@student.uitm.edu.my',
      email_verified: 'true',
      name: "NURUL AINA BINTI O'CONNOR-ALI",
      iss: 'https://accounts.google.com',
      exp: futureExp,
    })
    const firstSignIn = await googleAuthStudent({
      data: { idToken: 'google-new-student-token' },
    })
    expect(firstSignIn.ok).toBe(true)
    if (!firstSignIn.ok) return
    expect(firstSignIn.needsCampus).toBe(true)
    expect(firstSignIn.user.studentId).toBe('2024777001')
    expect(firstSignIn.user.isVerified).toBe(true)
    expect(firstSignIn.user.campus).toBe('')
    expect(firstSignIn.user.name).toBe("Nurul Aina Binti O'Connor-Ali")

    // Complete campus selection, then sign in again via Google -> needsCampus: false
    const setCampus = await completeCampusSelection({
      data: { campus: 'UiTM Kampus Dengkil' },
    })
    expect(setCampus.ok).toBe(true)
    await logoutStudent()

    mockGoogleTokenInfo({
      aud: 'uitm-step-client.apps.googleusercontent.com',
      email: '2024777001@student.uitm.edu.my',
      email_verified: true,
      name: 'Nurul Aina',
      iss: 'accounts.google.com',
      exp: futureExp,
    })
    const returningSignIn = await googleAuthStudent({
      data: { idToken: 'google-returning-token' },
    })
    expect(returningSignIn.ok).toBe(true)
    if (returningSignIn.ok) {
      expect(returningSignIn.needsCampus).toBe(false)
      expect(returningSignIn.user.campus).toBe('UiTM Kampus Dengkil')
    }
    await logoutStudent()

    // 2. Existing unverified email/password user -> auto-verified when signing in with Google
    await registerStudent({
      data: {
        email: '2024777002@student.uitm.edu.my',
        name: 'Faris Iskandar',
        password: 'password123',
        campus: 'UiTM Shah Alam',
      },
    })
    mockGoogleTokenInfo({
      aud: 'uitm-step-client.apps.googleusercontent.com',
      email: '2024777002@student.uitm.edu.my',
      email_verified: 'true',
      name: 'Faris Iskandar',
      iss: 'https://accounts.google.com',
      exp: futureExp,
    })
    const upgradedSignIn = await googleAuthStudent({
      data: { idToken: 'google-upgrade-unverified' },
    })
    expect(upgradedSignIn.ok).toBe(true)
    if (upgradedSignIn.ok) {
      expect(upgradedSignIn.user.isVerified).toBe(true)
      expect(upgradedSignIn.needsCampus).toBe(false)
    }
    await logoutStudent()

    // 3. Banned student signing in via Google -> stays banned with needsCampus: false
    await testDbHandle.db
      .update(schema.users)
      .set({ role: 'banned', campus: '' })
      .where(eq(schema.users.email, '2024777002@student.uitm.edu.my'))

    mockGoogleTokenInfo({
      aud: 'uitm-step-client.apps.googleusercontent.com',
      email: '2024777002@student.uitm.edu.my',
      email_verified: 'true',
      name: 'Faris Iskandar',
      iss: 'https://accounts.google.com',
      exp: futureExp,
    })
    const bannedGoogle = await googleAuthStudent({
      data: { idToken: 'google-banned-token-123' },
    })
    expect(bannedGoogle.ok).toBe(true)
    if (bannedGoogle.ok) {
      expect(bannedGoogle.user.role).toBe('banned')
      expect(bannedGoogle.needsCampus).toBe(false)
    }
  })

  it('signs and verifies session cookies when SESSION_SECRET is configured', async () => {
    process.env.SESSION_SECRET = 'super-secret-uitm-step-signing-key-32chars'

    const reg = await registerStudent({
      data: {
        email: '2024666001@student.uitm.edu.my',
        name: 'Signed Cookie Student',
        password: 'password123',
        campus: 'UiTM Shah Alam',
      },
    })
    expect(reg.ok).toBe(true)
    if (!reg.ok || !reg.devOtp) return

    const verified = await verifyStudentOtp({
      data: { email: reg.email, otp: reg.devOtp },
    })
    expect(verified.ok).toBe(true)

    const rawCookie = cookieJar.getCookie('uitm_step_session')
    expect(rawCookie).toMatch(/^[a-f0-9]+\.[a-f0-9]+$/)
    expect((await getCurrentUser())?.email).toBe(reg.email)

    // Tampered signature must be rejected
    cookieJar.setCookie('uitm_step_session', `${rawCookie?.split('.')[0]}.deadbeef`)
    expect(await getCurrentUser()).toBeNull()

    // Restore valid cookie and logout cleanly
    cookieJar.setCookie('uitm_step_session', rawCookie!)
    await logoutStudent()
    expect(await getCurrentUser()).toBeNull()
  })

  it('hides devOtp in production unless ALLOW_DEV_OTP=true and throttles repeated OTP resends', async () => {
    process.env.NODE_ENV = 'production'
    process.env.SESSION_SECRET = 'test-prod-session-secret-at-least-32-chars'
    delete process.env.ALLOW_DEV_OTP

    const reg = await registerStudent({
      data: {
        email: '2024666002@student.uitm.edu.my',
        name: 'Prod Gate Student',
        password: 'password123',
        campus: 'UiTM Shah Alam',
      },
    })
    expect(reg.ok).toBe(true)
    if (!reg.ok) return
    expect(reg.devOtp).toBeUndefined()

    const pending = await getPendingVerification()
    expect(pending.email).toBe('2024666002@student.uitm.edu.my')
    expect(pending.devOtp).toBeNull()

    const unverifiedLogin = await loginStudent({
      data: {
        email: '2024666002@student.uitm.edu.my',
        password: 'password123',
      },
    })
    expect(unverifiedLogin.ok).toBe(false)
    if (!unverifiedLogin.ok && 'devOtp' in unverifiedLogin) {
      expect(unverifiedLogin.devOtp).toBeUndefined()
    }

    // 3 resends allowed in 5 minutes; 4th is throttled
    for (let i = 0; i < 3; i += 1) {
      const r = await resendStudentOtp({
        data: { email: '2024666002@student.uitm.edu.my' },
      })
      expect(r.ok).toBe(true)
      if (r.ok) expect(r.devOtp).toBeUndefined()
    }
    const throttled = await resendStudentOtp({
      data: { email: '2024666002@student.uitm.edu.my' },
    })
    expect(throttled.ok).toBe(false)
    if (!throttled.ok) {
      expect(throttled.error).toMatch(/Too many/i)
    }
  })

  it('supports password reset, revokes active sessions, enforces single-use/rotation/expiry, and prevents enumeration', async () => {
    const email = '2024555001@student.uitm.edu.my'
    const reg = await registerStudent({
      data: {
        email,
        name: 'Aiman Hakimi',
        password: 'oldpassword123',
        campus: 'UiTM Shah Alam',
      },
    })
    expect(reg.ok).toBe(true)
    if (!reg.ok || !reg.devOtp) return

    const verified = await verifyStudentOtp({
      data: { email, otp: reg.devOtp },
    })
    expect(verified.ok).toBe(true)
    const oldSessionCookie = cookieJar.getCookie('uitm_step_session')
    expect(oldSessionCookie).toBeTruthy()
    expect((await getCurrentUser())?.email).toBe(email)

    const [userRow] = await testDbHandle.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1)
    expect(userRow).toBeTruthy()

    // Request first reset code, then request a second one to verify rotation supersedes the first
    const req1 = await requestPasswordReset({ data: { email } })
    expect(req1.ok).toBe(true)
    if (!req1.ok || !req1.devResetCode) return
    expect(req1.devResetCode).toMatch(/^\d{6}$/)

    const req2 = await requestPasswordReset({ data: { email } })
    expect(req2.ok).toBe(true)
    if (!req2.ok || !req2.devResetCode) return
    expect(req2.devResetCode).toMatch(/^\d{6}$/)
    expect(req2.message).toBe(req1.message)

    // Superseded first code fails (when different from second code)
    if (req1.devResetCode !== req2.devResetCode) {
      const supersededRes = await resetStudentPassword({
        data: {
          email,
          code: req1.devResetCode,
          newPassword: 'newpassword123',
        },
      })
      expect(supersededRes.ok).toBe(false)
    }

    // Valid second code succeeds and revokes ALL sessions for the user
    const resetOk = await resetStudentPassword({
      data: {
        email,
        code: req2.devResetCode,
        newPassword: 'newpassword123',
      },
    })
    expect(resetOk.ok).toBe(true)
    expect(await getCurrentUser()).toBeNull()

    const sessionsAfterReset = await testDbHandle.db
      .select()
      .from(schema.sessions)
      .where(eq(schema.sessions.userId, userRow.userId))
    expect(sessionsAfterReset).toHaveLength(0)

    // Even replaying the old session cookie returns null
    cookieJar.setCookie('uitm_step_session', oldSessionCookie!)
    expect(await getCurrentUser()).toBeNull()

    // Reusing the same reset code fails (single-use)
    const reuseRes = await resetStudentPassword({
      data: {
        email,
        code: req2.devResetCode,
        newPassword: 'anotherpassword123',
      },
    })
    expect(reuseRes.ok).toBe(false)

    // Old password fails; new password logs in
    const oldPwLogin = await loginStudent({
      data: { email, password: 'oldpassword123' },
    })
    expect(oldPwLogin.ok).toBe(false)

    const newPwLogin = await loginStudent({
      data: { email, password: 'newpassword123' },
    })
    expect(newPwLogin.ok).toBe(true)

    // Expired reset token is rejected
    const req3 = await requestPasswordReset({ data: { email } })
    expect(req3.ok).toBe(true)
    if (!req3.ok || !req3.devResetCode) return

    await testDbHandle.db
      .update(schema.passwordResetTokens)
      .set({ expiresAt: new Date(Date.now() - 60_000) })
      .where(eq(schema.passwordResetTokens.userId, userRow.userId))

    const expiredRes = await resetStudentPassword({
      data: {
        email,
        code: req3.devResetCode,
        newPassword: 'expiredpassword123',
      },
    })
    expect(expiredRes.ok).toBe(false)

    // Anti-enumeration: unknown, unverified, and banned accounts return identical neutral message with no devResetCode or DB token
    const unknownEmail = '2024555999@student.uitm.edu.my'
    const unknownRes = await requestPasswordReset({
      data: { email: unknownEmail },
    })
    expect(unknownRes).toEqual({
      ok: true,
      message: req1.message,
      email: unknownEmail,
      devResetCode: undefined,
    })

    const unverifiedEmail = '2024555002@student.uitm.edu.my'
    await registerStudent({
      data: {
        email: unverifiedEmail,
        name: 'Unverified Student',
        password: 'password123',
        campus: 'UiTM Shah Alam',
      },
    })
    const [unverifiedUser] = await testDbHandle.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, unverifiedEmail))
      .limit(1)
    const unverifiedRes = await requestPasswordReset({
      data: { email: unverifiedEmail },
    })
    expect(unverifiedRes).toEqual({
      ok: true,
      message: req1.message,
      email: unverifiedEmail,
      devResetCode: undefined,
    })
    const unverifiedTokens = await testDbHandle.db
      .select()
      .from(schema.passwordResetTokens)
      .where(eq(schema.passwordResetTokens.userId, unverifiedUser.userId))
    expect(unverifiedTokens).toHaveLength(0)

    const bannedEmail = '2024555003@student.uitm.edu.my'
    const bannedReg = await registerStudent({
      data: {
        email: bannedEmail,
        name: 'Banned Student',
        password: 'password123',
        campus: 'UiTM Shah Alam',
      },
    })
    expect(bannedReg.ok).toBe(true)
    await testDbHandle.db
      .update(schema.users)
      .set({ isVerified: true, role: 'banned' })
      .where(eq(schema.users.email, bannedEmail))
    const [bannedUser] = await testDbHandle.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, bannedEmail))
      .limit(1)
    const bannedRes = await requestPasswordReset({
      data: { email: bannedEmail },
    })
    expect(bannedRes).toEqual({
      ok: true,
      message: req1.message,
      email: bannedEmail,
      devResetCode: undefined,
    })
    const bannedTokens = await testDbHandle.db
      .select()
      .from(schema.passwordResetTokens)
      .where(eq(schema.passwordResetTokens.userId, bannedUser.userId))
    expect(bannedTokens).toHaveLength(0)

    // Non-UiTM email format rejected
    const nonUitmRes = await requestPasswordReset({
      data: { email: 'outsider@gmail.com' },
    })
    expect(nonUitmRes.ok).toBe(false)
  })

  it('hides devResetCode in production and rate-limits password reset requests and submissions', async () => {
    process.env.NODE_ENV = 'production'
    process.env.SESSION_SECRET = 'test-prod-session-secret-at-least-32-chars'
    delete process.env.ALLOW_DEV_OTP

    const email = '2024555010@student.uitm.edu.my'
    const reg = await registerStudent({
      data: {
        email,
        name: 'Prod Reset Student',
        password: 'password123',
        campus: 'UiTM Shah Alam',
      },
    })
    expect(reg.ok).toBe(true)
    await testDbHandle.db
      .update(schema.users)
      .set({ isVerified: true, otpCode: null })
      .where(eq(schema.users.email, email))

    // 3 reset requests allowed in 5 minutes; devResetCode suppressed in production
    for (let i = 0; i < 3; i += 1) {
      const r = await requestPasswordReset({ data: { email } })
      expect(r.ok).toBe(true)
      if (r.ok) expect(r.devResetCode).toBeUndefined()
    }
    const reqThrottled = await requestPasswordReset({ data: { email } })
    expect(reqThrottled.ok).toBe(false)
    if (!reqThrottled.ok) {
      expect(reqThrottled.error).toMatch(/Too many/i)
    }

    // 5 reset submissions allowed in 10 minutes; 6th is throttled
    for (let i = 0; i < 5; i += 1) {
      const r = await resetStudentPassword({
        data: { email, code: '000000', newPassword: 'newpassword123' },
      })
      expect(r.ok).toBe(false)
    }
    const submitThrottled = await resetStudentPassword({
      data: { email, code: '000000', newPassword: 'newpassword123' },
    })
    expect(submitThrottled.ok).toBe(false)
    if (!submitThrottled.ok) {
      expect(submitThrottled.error).toMatch(/Too many/i)
    }
  })

  it('fails closed in production without SESSION_SECRET, expires signup OTPs, and rate-limits googleAuthStudent', async () => {
    // 1. Expired signup OTP is rejected
    const expEmail = '2024555020@student.uitm.edu.my'
    const expReg = await registerStudent({
      data: {
        email: expEmail,
        name: 'Expired OTP Student',
        password: 'password123',
        campus: 'UiTM Shah Alam',
      },
    })
    expect(expReg.ok).toBe(true)
    if (!expReg.ok || !expReg.devOtp) return

    await testDbHandle.db
      .update(schema.users)
      .set({ otpExpiresAt: new Date(Date.now() - 60_000) })
      .where(eq(schema.users.email, expEmail))

    const expiredVerify = await verifyStudentOtp({
      data: { email: expEmail, otp: expReg.devOtp },
    })
    expect(expiredVerify.ok).toBe(false)

    // 2. googleAuthStudent rate-limits after 20 requests/min per IP
    delete process.env.GOOGLE_CLIENT_ID
    for (let i = 0; i < 20; i += 1) {
      await googleAuthStudent({ data: { idToken: 'dummy-token-123456' } })
    }
    const googleThrottled = await googleAuthStudent({
      data: { idToken: 'dummy-token-123456' },
    })
    expect(googleThrottled.ok).toBe(false)
    if (!googleThrottled.ok) {
      expect(googleThrottled.error).toMatch(/Too many/i)
    }

    // 3. Missing SESSION_SECRET throws in production
    process.env.NODE_ENV = 'production'
    delete process.env.SESSION_SECRET
    cookieJar.setCookie('uitm_step_session', 'abc.def')
    await expect(getCurrentUser()).rejects.toThrow(/SESSION_SECRET/i)
  })
})
