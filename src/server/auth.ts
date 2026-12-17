import crypto from 'node:crypto'
import { createServerFn } from '@tanstack/react-start'
import { deleteCookie, getCookie, setCookie } from '@tanstack/react-start/server'
import bcrypt from 'bcryptjs'
import { eq, or } from 'drizzle-orm'
import { z } from 'zod'
import { getDb, schema } from '../db'
import { extractStudentId, isUitmStudentEmail, resolveCampusValue } from '../lib/uitm'

const SESSION_COOKIE_NAME = 'uitm_step_session'
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 // 24 hours
const VERIFY_EMAIL_COOKIE_NAME = 'uitm_step_verify_email'
const VERIFY_EMAIL_COOKIE_TTL_SEC = 60 * 15 // 15 minutes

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
  const token = getCookie(SESSION_COOKIE_NAME)
  if (!token) return null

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
    .where(eq(schema.sessions.id, token))
    .limit(1)

  const row = rows[0]
  if (!row) return null

  if (row.expiresAt.getTime() < Date.now()) {
    await db.delete(schema.sessions).where(eq(schema.sessions.id, token))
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

async function createUserSession(userId: number): Promise<void> {
  const db = await getDb()
  const sessionId = crypto.randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS)

  await db.insert(schema.sessions).values({
    id: sessionId,
    userId,
    data: JSON.stringify({ userId }),
    expiresAt,
  })

  setCookie(SESSION_COOKIE_NAME, sessionId, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
    secure: process.env.NODE_ENV === 'production',
  })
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

function setVerifyEmailCookie(email: string): void {
  setCookie(VERIFY_EMAIL_COOKIE_NAME, email.toLowerCase(), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: VERIFY_EMAIL_COOKIE_TTL_SEC,
    secure: process.env.NODE_ENV === 'production',
  })
}

function clearVerifyEmailCookie(): void {
  deleteCookie(VERIFY_EMAIL_COOKIE_NAME, { path: '/' })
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
      password: z.string().min(1, 'Password is required.'),
    }),
  )
  .handler(async ({ data }) => {
    const email = data.email.toLowerCase()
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
      let otpCode = user.otpCode
      if (!otpCode) {
        otpCode = String(crypto.randomInt(100000, 999999))
        await db
          .update(schema.users)
          .set({ otpCode })
          .where(eq(schema.users.userId, user.userId))
      }
      setVerifyEmailCookie(user.email)
      return {
        ok: false as const,
        error:
          'Account email is not verified yet. Enter your 6-digit verification code to continue.',
        needsVerification: true as const,
        email: user.email,
        devOtp: otpCode,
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
      password: z.string().min(6, 'Password must be at least 6 characters.'),
      campus: z.string().trim().min(2, 'Please select your UiTM campus.'),
    }),
  )
  .handler(async ({ data }) => {
    const email = data.email.toLowerCase()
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
      otpCode,
    })

    setVerifyEmailCookie(email)

    return {
      ok: true as const,
      email,
      studentId,
      devOtp: otpCode,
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
      devOtp: user.otpCode ?? null,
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
    const existingCookieEmail = getCookie(VERIFY_EMAIL_COOKIE_NAME)
      ?.trim()
      .toLowerCase()

    const db = await getDb()
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1)

    if (!user) {
      return {
        ok: false as const,
        error: 'No pending student account found for that email. Register first.',
      }
    }

    if (user.role === 'banned') {
      return {
        ok: false as const,
        error: 'This account is suspended. Sign in to submit an appeal.',
      }
    }

    if (user.isVerified) {
      clearVerifyEmailCookie()
      return {
        ok: false as const,
        error:
          'This account is already verified. Sign in with your password or Google.',
      }
    }

    const otpCode = String(crypto.randomInt(100000, 999999))
    await db
      .update(schema.users)
      .set({ otpCode })
      .where(eq(schema.users.userId, user.userId))

    setVerifyEmailCookie(user.email)

    const canRevealDevOtp =
      process.env.NODE_ENV !== 'production' || existingCookieEmail === user.email

    return {
      ok: true as const,
      email: user.email,
      devOtp: canRevealDevOtp ? otpCode : undefined,
    }
  })

export const verifyStudentOtp = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      email: z.string().trim().email(),
      otp: z.string().trim().length(6, 'Enter the 6-digit verification code.'),
    }),
  )
  .handler(async ({ data }) => {
    const email = data.email.toLowerCase()
    const db = await getDb()
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1)

    if (!user) {
      return { ok: false as const, error: 'Student account not found.' }
    }

    if (user.isVerified) {
      clearVerifyEmailCookie()
      return {
        ok: false as const,
        error: 'This account is already verified. Sign in to continue.',
      }
    }

    if (user.otpCode !== data.otp) {
      return { ok: false as const, error: 'Invalid 6-digit OTP code.' }
    }

    await db
      .update(schema.users)
      .set({ isVerified: true, otpCode: null })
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
        .set({ isVerified: true, otpCode: null })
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

export const logoutStudent = createServerFn({ method: 'POST' }).handler(
  async () => {
    const token = getCookie(SESSION_COOKIE_NAME)
    if (token) {
      const db = await getDb()
      await db.delete(schema.sessions).where(eq(schema.sessions.id, token))
    }
    deleteCookie(SESSION_COOKIE_NAME, { path: '/' })
    clearVerifyEmailCookie()
    return { ok: true as const }
  },
)
