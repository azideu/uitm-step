import crypto from 'node:crypto'
import { createServerFn } from '@tanstack/react-start'
import { deleteCookie, getCookie, setCookie } from '@tanstack/react-start/server'
import bcrypt from 'bcryptjs'
import { and, desc, eq, gt, isNull, or } from 'drizzle-orm'
import { z } from 'zod'
import { getDb, schema } from '../db'
import { extractStudentId, isUitmStudentEmail, resolveCampusValue } from '../lib/uitm'
import { sendOtpEmail, sendPasswordResetEmail } from './mail'
import { checkIpAndKeyRateLimit, checkRateLimit, getClientIp } from './rateLimit'
import {
  createUserSession,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from './session'

const VERIFY_EMAIL_COOKIE_NAME = 'uitm_step_verify_email'
const DEV_OTP_COOKIE_NAME = 'uitm_step_dev_otp'
const VERIFY_EMAIL_COOKIE_TTL_SEC = 60 * 15 // 15 minutes
const SIGNUP_OTP_TTL_MS = 1000 * 60 * 15 // 15 minutes
const PASSWORD_RESET_TTL_MS = 1000 * 60 * 15 // 15 minutes
const NEUTRAL_RESET_MESSAGE =
  'If a verified @student.uitm.edu.my account exists for that email, a 6-digit reset code has been sent.'
const NEUTRAL_VERIFY_RESEND_MESSAGE =
  'If a pending @student.uitm.edu.my registration exists for that email, a fresh 6-digit verification code has been sent.'

function hashSignupOtp(email: string, otp: string): string {
  return crypto
    .createHash('sha256')
    .update(`signup:${email.toLowerCase()}:${otp}`)
    .digest('hex')
}

function hashResetCode(userId: number, code: string): string {
  return crypto.createHash('sha256').update(`${userId}:${code}`).digest('hex')
}

function safeHexEqual(aHex: string, bHex: string): boolean {
  if (!/^[a-f0-9]+$/i.test(aHex) || !/^[a-f0-9]+$/i.test(bHex)) return false
  const aBuf = Buffer.from(aHex, 'hex')
  const bBuf = Buffer.from(bHex, 'hex')
  if (aBuf.length !== bBuf.length) return false
  return crypto.timingSafeEqual(aBuf, bBuf)
}

export function shouldExposeDevOtp(): boolean {
  return (
    process.env.NODE_ENV !== 'production' ||
    process.env.ALLOW_DEV_OTP === 'true'
  )
}

export interface AuthUser {
  userId: number
  studentId: string
  name: string
  email: string
  campus: string
  role: 'student' | 'admin' | 'banned'
  isVerified: boolean
  profilePicture: string | null
  bio: string | null
}

async function resolveSessionUser(): Promise<AuthUser | null> {
  const rawToken = getCookie(SESSION_COOKIE_NAME)
  if (!rawToken) return null

  const sessionId = verifySessionToken(rawToken)
  if (!sessionId) return null

  const db = await getDb()
  const rows = await db
    .select({
      sessionId: schema.sessions.id,
      expiresAt: schema.sessions.expiresAt,
      userId: schema.users.userId,
      studentId: schema.users.studentId,
      name: schema.users.name,
      email: schema.users.email,
      campus: schema.users.campus,
      role: schema.users.role,
      isVerified: schema.users.isVerified,
      profilePicture: schema.users.profilePicture,
      bio: schema.users.bio,
    })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.userId))
    .where(eq(schema.sessions.id, sessionId))
    .limit(1)

  const row = rows[0]
  if (!row) return null

  if (row.expiresAt.getTime() < Date.now()) {
    await db.delete(schema.sessions).where(eq(schema.sessions.id, sessionId))
    return null
  }

  return {
    userId: row.userId,
    studentId: row.studentId,
    name: row.name,
    email: row.email,
    campus: row.campus,
    role: row.role,
    isVerified: row.isVerified,
    profilePicture: row.profilePicture,
    bio: row.bio,
  }
}

function toAuthUser(row: {
  userId: number
  studentId: string
  name: string
  email: string
  campus: string
  role: 'student' | 'admin' | 'banned'
  isVerified: boolean
  profilePicture: string | null
  bio: string | null
}): AuthUser {
  return {
    userId: row.userId,
    studentId: row.studentId,
    name: row.name,
    email: row.email,
    campus: row.campus,
    role: row.role,
    isVerified: row.isVerified,
    profilePicture: row.profilePicture,
    bio: row.bio,
  }
}

function setVerifyEmailCookie(email: string, devOtp?: string): void {
  setCookie(VERIFY_EMAIL_COOKIE_NAME, email.toLowerCase(), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: VERIFY_EMAIL_COOKIE_TTL_SEC,
    secure: process.env.NODE_ENV === 'production',
  })
  if (shouldExposeDevOtp() && devOtp) {
    setCookie(DEV_OTP_COOKIE_NAME, devOtp, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: VERIFY_EMAIL_COOKIE_TTL_SEC,
      secure: process.env.NODE_ENV === 'production',
    })
  } else {
    deleteCookie(DEV_OTP_COOKIE_NAME, { path: '/' })
  }
}

function clearVerifyEmailCookie(): void {
  deleteCookie(VERIFY_EMAIL_COOKIE_NAME, { path: '/' })
  deleteCookie(DEV_OTP_COOKIE_NAME, { path: '/' })
}

function normalizeDisplayName(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return 'UiTM Student'
  const normalized = trimmed
    .toLowerCase()
    .split(/(\s+|-|')/)
    .map((part) => {
      if (!part || /^(\s+|-|')$/.test(part)) return part
      return part.charAt(0).toUpperCase() + part.slice(1)
    })
    .join('')
  return normalized.slice(0, 100)
}

async function verifyGoogleIdToken(
  idToken: string,
  expectedClientId: string,
): Promise<{ email: string; name: string } | null> {
  const trimmedToken = idToken.trim()
  const trimmedAud = expectedClientId.trim()
  if (!trimmedToken || !trimmedAud) return null

  try {
    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(trimmedToken)}`,
      { signal: AbortSignal.timeout(10_000) },
    )
    if (!res.ok) return null
    const payload = (await res.json()) as Record<string, unknown> | null
    if (!payload || typeof payload !== 'object') return null

    if (payload.aud !== trimmedAud) return null

    const emailVerified =
      payload.email_verified === true || payload.email_verified === 'true'
    if (!emailVerified) return null

    if (
      typeof payload.iss === 'string' &&
      payload.iss !== 'https://accounts.google.com' &&
      payload.iss !== 'accounts.google.com'
    ) {
      return null
    }

    const expSeconds = Number(payload.exp)
    if (!Number.isFinite(expSeconds) || expSeconds * 1000 <= Date.now()) {
      return null
    }

    const email = typeof payload.email === 'string' ? payload.email.trim() : ''
    if (!email) return null

    const name =
      typeof payload.name === 'string' && payload.name.trim()
        ? payload.name.trim()
        : 'UiTM Student'

    return { email, name }
  } catch {
    return null
  }
}

export const getAuthConfig = createServerFn({ method: 'GET' }).handler(
  async (): Promise<{ googleClientId: string | null }> => {
    const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || null
    return { googleClientId }
  },
)

export const getCurrentUser = createServerFn({ method: 'GET' }).handler(
  async (): Promise<AuthUser | null> => {
    return resolveSessionUser()
  },
)

export const loginStudent = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      email: z.string().trim().email('Enter a valid @student.uitm.edu.my email.'),
      password: z
        .string()
        .min(1, 'Password is required.')
        .max(128, 'Password is too long.'),
    }),
  )
  .handler(async ({ data }) => {
    const email = data.email.toLowerCase()
    const rate = checkIpAndKeyRateLimit({
      key: `login:${email}`,
      limit: 10,
      windowMs: 60_000,
      ipPrefix: 'login-ip',
      ipLimit: 30,
    })
    if (!rate.allowed) {
      return {
        ok: false as const,
        error: `Too many sign-in attempts. Try again in ${rate.retryAfterSec}s.`,
      }
    }

    const db = await getDb()
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1)

    if (!user) {
      return { ok: false as const, error: 'Invalid UiTM email or password.' }
    }

    const valid = await bcrypt.compare(data.password, user.password)
    if (!valid) {
      return { ok: false as const, error: 'Invalid UiTM email or password.' }
    }

    if (user.role !== 'banned' && !user.isVerified) {
      const otpCode = String(crypto.randomInt(100000, 999999))
      await db
        .update(schema.users)
        .set({
          otpCode: hashSignupOtp(user.email, otpCode),
          otpExpiresAt: new Date(Date.now() + SIGNUP_OTP_TTL_MS),
        })
        .where(eq(schema.users.userId, user.userId))
      setVerifyEmailCookie(user.email, otpCode)
      await sendOtpEmail({ to: user.email, name: user.name, otpCode })
      return {
        ok: false as const,
        error:
          'Account email is not verified yet. Enter your 6-digit verification code to continue.',
        needsVerification: true as const,
        email: user.email,
        devOtp: shouldExposeDevOtp() ? otpCode : undefined,
      }
    }

    await createUserSession(user.userId)
    return {
      ok: true as const,
      user: toAuthUser(user),
    }
  })

export const registerStudent = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      email: z.string().trim().email(),
      name: z.string().trim().min(2, 'Full name must be at least 2 characters.'),
      password: z
        .string()
        .min(6, 'Password must be at least 6 characters.')
        .max(128, 'Password is too long.'),
      campus: z.string().trim().min(2, 'Please select your UiTM campus.'),
    }),
  )
  .handler(async ({ data }) => {
    const email = data.email.toLowerCase()
    const rate = checkIpAndKeyRateLimit({
      key: `register:${email}`,
      limit: 5,
      windowMs: 600_000,
      ipPrefix: 'register-ip',
      ipLimit: 15,
    })
    if (!rate.allowed) {
      return {
        ok: false as const,
        error: `Too many registration attempts. Try again in ${rate.retryAfterSec}s.`,
      }
    }

    if (!isUitmStudentEmail(email)) {
      return {
        ok: false as const,
        error:
          'Account registration requires a 10-digit @student.uitm.edu.my email address.',
      }
    }

    const studentId = extractStudentId(email)
    if (!studentId) {
      return {
        ok: false as const,
        error: 'Could not extract a 10-digit Student ID from your email.',
      }
    }

    const db = await getDb()
    const existing = await db
      .select({ userId: schema.users.userId })
      .from(schema.users)
      .where(
        or(eq(schema.users.email, email), eq(schema.users.studentId, studentId)),
      )
      .limit(1)

    if (existing.length > 0) {
      return {
        ok: false as const,
        error: 'An account with this student email or Student ID already exists.',
      }
    }

    const hashedPassword = await bcrypt.hash(data.password, 10)
    const otpCode = String(crypto.randomInt(100000, 999999))
    const resolvedCampus = resolveCampusValue(data.campus) || data.campus.trim()

    await db.insert(schema.users).values({
      studentId,
      name: data.name,
      email,
      password: hashedPassword,
      campus: resolvedCampus,
      role: 'student',
      isVerified: false,
      otpCode: hashSignupOtp(email, otpCode),
      otpExpiresAt: new Date(Date.now() + SIGNUP_OTP_TTL_MS),
    })

    setVerifyEmailCookie(email, otpCode)
    await sendOtpEmail({ to: email, name: data.name, otpCode })

    return {
      ok: true as const,
      email,
      studentId,
      devOtp: shouldExposeDevOtp() ? otpCode : undefined,
    }
  })

export const getPendingVerification = createServerFn({ method: 'GET' }).handler(
  async (): Promise<{ email: string | null; devOtp: string | null }> => {
    const pendingEmail = getCookie(VERIFY_EMAIL_COOKIE_NAME)?.trim().toLowerCase()
    if (!pendingEmail) {
      return { email: null, devOtp: null }
    }

    const db = await getDb()
    const [user] = await db
      .select({
        email: schema.users.email,
        isVerified: schema.users.isVerified,
        role: schema.users.role,
        otpCode: schema.users.otpCode,
      })
      .from(schema.users)
      .where(eq(schema.users.email, pendingEmail))
      .limit(1)

    if (!user || user.isVerified || user.role === 'banned') {
      clearVerifyEmailCookie()
      return { email: null, devOtp: null }
    }

    return {
      email: user.email,
      devOtp: shouldExposeDevOtp()
        ? (getCookie(DEV_OTP_COOKIE_NAME) ?? null)
        : null,
    }
  },
)

export const resendStudentOtp = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      email: z.string().trim().email('Enter your @student.uitm.edu.my email.'),
    }),
  )
  .handler(async ({ data }) => {
    const email = data.email.toLowerCase()
    if (!isUitmStudentEmail(email)) {
      return {
        ok: false as const,
        error: 'Enter a 10-digit @student.uitm.edu.my student email address.',
      }
    }

    const rate = checkIpAndKeyRateLimit({
      key: `resend-otp:${email}`,
      limit: 3,
      windowMs: 300_000,
      ipPrefix: 'resend-otp-ip',
      ipLimit: 10,
    })
    if (!rate.allowed) {
      return {
        ok: false as const,
        error: `Too many code requests. Try again in ${rate.retryAfterSec}s.`,
      }
    }

    const db = await getDb()
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1)

    if (!user || user.role === 'banned' || user.isVerified) {
      if (user?.isVerified) {
        clearVerifyEmailCookie()
      }
      return {
        ok: true as const,
        email,
        message: NEUTRAL_VERIFY_RESEND_MESSAGE,
        devOtp: undefined,
      }
    }

    const otpCode = String(crypto.randomInt(100000, 999999))
    await db
      .update(schema.users)
      .set({
        otpCode: hashSignupOtp(user.email, otpCode),
        otpExpiresAt: new Date(Date.now() + SIGNUP_OTP_TTL_MS),
      })
      .where(eq(schema.users.userId, user.userId))

    setVerifyEmailCookie(user.email, otpCode)
    await sendOtpEmail({ to: user.email, name: user.name, otpCode })

    return {
      ok: true as const,
      email: user.email,
      message: NEUTRAL_VERIFY_RESEND_MESSAGE,
      devOtp: shouldExposeDevOtp() ? otpCode : undefined,
    }
  })

export const verifyStudentOtp = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      email: z.string().trim().email(),
      otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit verification code.'),
    }),
  )
  .handler(async ({ data }) => {
    const email = data.email.toLowerCase()
    const rate = checkIpAndKeyRateLimit({
      key: `verify-otp:${email}`,
      limit: 10,
      windowMs: 600_000,
      ipPrefix: 'verify-otp-ip',
      ipLimit: 20,
    })
    if (!rate.allowed) {
      return {
        ok: false as const,
        error: `Too many verification attempts. Try again in ${rate.retryAfterSec}s.`,
      }
    }

    const invalidOtpError =
      'Invalid or expired 6-digit verification code. Request a new code and try again.'

    const db = await getDb()
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1)

    if (!user || user.isVerified || user.role === 'banned') {
      if (user?.isVerified) clearVerifyEmailCookie()
      return { ok: false as const, error: invalidOtpError }
    }

    const isExpired =
      !user.otpExpiresAt || user.otpExpiresAt.getTime() <= Date.now()
    if (
      isExpired ||
      !user.otpCode ||
      !safeHexEqual(user.otpCode, hashSignupOtp(email, data.otp))
    ) {
      return { ok: false as const, error: invalidOtpError }
    }

    await db
      .update(schema.users)
      .set({ isVerified: true, otpCode: null, otpExpiresAt: null })
      .where(eq(schema.users.userId, user.userId))

    clearVerifyEmailCookie()
    await createUserSession(user.userId)
    return {
      ok: true as const,
      user: toAuthUser({ ...user, isVerified: true }),
    }
  })

export const googleAuthStudent = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      idToken: z.string().trim().min(10, 'Missing Google credential.'),
    }),
  )
  .handler(async ({ data }) => {
    const clientIp = getClientIp() ?? 'global'
    const googleRate = checkRateLimit(`google-auth:${clientIp}`, {
      limit: 20,
      windowMs: 60_000,
    })
    if (!googleRate.allowed) {
      return {
        ok: false as const,
        error: `Too many Google sign-in attempts. Try again in ${googleRate.retryAfterSec}s.`,
      }
    }

    const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || ''
    if (!googleClientId) {
      return {
        ok: false as const,
        error: 'Google sign-in is not configured on this server.',
      }
    }

    const verified = await verifyGoogleIdToken(data.idToken, googleClientId)
    if (!verified) {
      return {
        ok: false as const,
        error:
          'Google token verification failed. Try again or sign in with your password.',
      }
    }

    const email = verified.email.toLowerCase()
    const studentId = extractStudentId(email)
    if (!isUitmStudentEmail(email) || !studentId) {
      return {
        ok: false as const,
        error:
          'Only 10-digit @student.uitm.edu.my Google accounts are permitted on UiTM STEP.',
      }
    }

    const db = await getDb()
    let [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1)

    if (!user) {
      const [idCollision] = await db
        .select({ userId: schema.users.userId })
        .from(schema.users)
        .where(eq(schema.users.studentId, studentId))
        .limit(1)

      if (idCollision) {
        return {
          ok: false as const,
          error:
            'A student account with this Student ID already exists under another email.',
        }
      }

      const randomPasswordHash = await bcrypt.hash(
        crypto.randomBytes(32).toString('hex'),
        10,
      )
      const normalizedName = normalizeDisplayName(verified.name)

      const [inserted] = await db
        .insert(schema.users)
        .values({
          studentId,
          name: normalizedName,
          email,
          password: randomPasswordHash,
          campus: '',
          role: 'student',
          isVerified: true,
          otpCode: null,
        })
        .returning()

      user = inserted
    } else if (user.role !== 'banned' && !user.isVerified) {
      const [updated] = await db
        .update(schema.users)
        .set({ isVerified: true, otpCode: null, otpExpiresAt: null })
        .where(eq(schema.users.userId, user.userId))
        .returning()
      user = updated
      clearVerifyEmailCookie()
    }

    await createUserSession(user.userId)
    const needsCampus = user.role !== 'banned' && user.campus.trim() === ''

    return {
      ok: true as const,
      user: toAuthUser(user),
      needsCampus,
    }
  })

export const completeCampusSelection = createServerFn({ method: 'POST' })
  .validator(z.object({ campus: z.string().trim().min(2) }))
  .handler(async ({ data }) => {
    const user = await resolveSessionUser()
    if (!user) return { ok: false as const, error: 'Authentication required.' }

    if (user.role === 'banned') {
      return { ok: false as const, error: 'Your account has been suspended.' }
    }

    const canonicalCampus = resolveCampusValue(data.campus)
    if (!canonicalCampus) {
      return {
        ok: false as const,
        error: 'Please select a valid UiTM campus from the list.',
      }
    }

    const db = await getDb()
    await db
      .update(schema.users)
      .set({ campus: canonicalCampus })
      .where(eq(schema.users.userId, user.userId))

    return { ok: true as const, campus: canonicalCampus }
  })

export const requestPasswordReset = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      email: z.string().trim().email('Enter a valid @student.uitm.edu.my email.'),
    }),
  )
  .handler(async ({ data }) => {
    const email = data.email.toLowerCase()
    if (!isUitmStudentEmail(email)) {
      return {
        ok: false as const,
        error: 'Enter a 10-digit @student.uitm.edu.my student email address.',
      }
    }

    const rate = checkIpAndKeyRateLimit({
      key: `reset-req:${email}`,
      limit: 3,
      windowMs: 300_000,
      ipPrefix: 'reset-req-ip',
      ipLimit: 10,
    })
    if (!rate.allowed) {
      return {
        ok: false as const,
        error: `Too many password reset requests. Try again in ${rate.retryAfterSec}s.`,
      }
    }

    const db = await getDb()
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1)

    if (!user || !user.isVerified || user.role === 'banned') {
      return {
        ok: true as const,
        message: NEUTRAL_RESET_MESSAGE,
        email,
        devResetCode: undefined,
      }
    }

    await db
      .delete(schema.passwordResetTokens)
      .where(
        and(
          eq(schema.passwordResetTokens.userId, user.userId),
          isNull(schema.passwordResetTokens.usedAt),
        ),
      )

    const resetCode = String(crypto.randomInt(100000, 999999))
    await db.insert(schema.passwordResetTokens).values({
      userId: user.userId,
      codeHash: hashResetCode(user.userId, resetCode),
      expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
    })

    await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetCode,
    })

    return {
      ok: true as const,
      message: NEUTRAL_RESET_MESSAGE,
      email: user.email,
      devResetCode: shouldExposeDevOtp() ? resetCode : undefined,
    }
  })

export const resetStudentPassword = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      email: z.string().trim().email('Enter a valid @student.uitm.edu.my email.'),
      code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit reset code.'),
      newPassword: z
        .string()
        .min(8, 'New password must be at least 8 characters.')
        .max(128, 'New password is too long.'),
    }),
  )
  .handler(async ({ data }) => {
    const email = data.email.toLowerCase()
    const rate = checkIpAndKeyRateLimit({
      key: `reset-submit:${email}`,
      limit: 5,
      windowMs: 600_000,
      ipPrefix: 'reset-submit-ip',
      ipLimit: 15,
    })
    if (!rate.allowed) {
      return {
        ok: false as const,
        error: `Too many reset attempts. Try again in ${rate.retryAfterSec}s.`,
      }
    }

    const invalidError =
      'Invalid or expired reset code. Request a new 6-digit code and try again.'

    const db = await getDb()
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1)

    if (!user || !user.isVerified || user.role === 'banned') {
      return { ok: false as const, error: invalidError }
    }

    const [token] = await db
      .select()
      .from(schema.passwordResetTokens)
      .where(
        and(
          eq(schema.passwordResetTokens.userId, user.userId),
          isNull(schema.passwordResetTokens.usedAt),
          gt(schema.passwordResetTokens.expiresAt, new Date()),
        ),
      )
      .orderBy(
        desc(schema.passwordResetTokens.createdAt),
        desc(schema.passwordResetTokens.tokenId),
      )
      .limit(1)

    if (
      !token ||
      !safeHexEqual(token.codeHash, hashResetCode(user.userId, data.code))
    ) {
      return { ok: false as const, error: invalidError }
    }

    const newPasswordHash = await bcrypt.hash(data.newPassword, 10)
    const consumed = await db.transaction(async (tx) => {
      const claimed = await tx
        .update(schema.passwordResetTokens)
        .set({ usedAt: new Date() })
        .where(
          and(
            eq(schema.passwordResetTokens.tokenId, token.tokenId),
            isNull(schema.passwordResetTokens.usedAt),
          ),
        )
        .returning({ tokenId: schema.passwordResetTokens.tokenId })

      if (claimed.length === 0) return false

      await tx
        .update(schema.users)
        .set({ password: newPasswordHash })
        .where(eq(schema.users.userId, user.userId))

      await tx
        .delete(schema.sessions)
        .where(eq(schema.sessions.userId, user.userId))

      return true
    })

    if (!consumed) {
      return { ok: false as const, error: invalidError }
    }

    deleteCookie(SESSION_COOKIE_NAME, { path: '/' })
    return { ok: true as const }
  })

export const logoutStudent = createServerFn({ method: 'POST' }).handler(
  async () => {
    const rawToken = getCookie(SESSION_COOKIE_NAME)
    const sessionId = rawToken ? verifySessionToken(rawToken) : null
    if (sessionId) {
      const db = await getDb()
      await db.delete(schema.sessions).where(eq(schema.sessions.id, sessionId))
    }
    deleteCookie(SESSION_COOKIE_NAME, { path: '/' })
    clearVerifyEmailCookie()
    return { ok: true as const }
  },
)
