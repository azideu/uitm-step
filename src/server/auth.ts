import crypto from 'node:crypto'
import { createServerFn } from '@tanstack/react-start'
import { deleteCookie, getCookie, setCookie } from '@tanstack/react-start/server'
import bcrypt from 'bcryptjs'
import { eq, or } from 'drizzle-orm'
import { z } from 'zod'
import { getDb, schema } from '../db'
import { extractStudentId, isUitmStudentEmail } from '../lib/uitm'

const SESSION_COOKIE_NAME = 'uitm_step_session'
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 // 24 hours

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

    if (!user.isVerified) {
      return {
        ok: false as const,
        error: 'Account email is not verified yet. Complete OTP verification first.',
        needsVerification: true,
      }
    }

    if (user.role === 'banned') {
      return {
        ok: false as const,
        error: 'Your account has been suspended.',
      }
    }

    await createUserSession(user.userId)
    return {
      ok: true as const,
      user: {
        userId: user.userId,
        studentId: user.studentId,
        name: user.name,
        email: user.email,
        campus: user.campus,
        role: user.role,
        isVerified: user.isVerified,
        profilePicture: user.profilePicture,
        bio: user.bio,
      },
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

    await db.insert(schema.users).values({
      studentId,
      name: data.name,
      email,
      password: hashedPassword,
      campus: data.campus,
      role: 'student',
      isVerified: false,
      otpCode,
    })

    return {
      ok: true as const,
      email,
      studentId,
      devOtp: otpCode,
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

    if (user.otpCode !== data.otp) {
      return { ok: false as const, error: 'Invalid 6-digit OTP code.' }
    }

    await db
      .update(schema.users)
      .set({ isVerified: true, otpCode: null })
      .where(eq(schema.users.userId, user.userId))

    await createUserSession(user.userId)
    return { ok: true as const }
  })

export const completeCampusSelection = createServerFn({ method: 'POST' })
  .validator(z.object({ campus: z.string().trim().min(2) }))
  .handler(async ({ data }) => {
    const user = await resolveSessionUser()
    if (!user) return { ok: false as const, error: 'Authentication required.' }

    const db = await getDb()
    await db
      .update(schema.users)
      .set({ campus: data.campus })
      .where(eq(schema.users.userId, user.userId))

    return { ok: true as const }
  })

export const logoutStudent = createServerFn({ method: 'POST' }).handler(
  async () => {
    const token = getCookie(SESSION_COOKIE_NAME)
    if (token) {
      const db = await getDb()
      await db.delete(schema.sessions).where(eq(schema.sessions.id, token))
    }
    deleteCookie(SESSION_COOKIE_NAME, { path: '/' })
    return { ok: true as const }
  },
)
