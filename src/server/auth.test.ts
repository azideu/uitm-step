import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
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
}))

vi.mock('../db', () => ({
  getDb: async () => testDbHandle.db,
  schema,
}))

import {
  completeCampusSelection,
  getCurrentUser,
  loginStudent,
  logoutStudent,
  registerStudent,
  verifyStudentOtp,
} from './auth'

describe('server/auth', () => {
  beforeAll(async () => {
    testDbHandle = await createInMemoryTestDb({ seed: false })
  })

  afterAll(async () => {
    await testDbHandle.close()
  })

  beforeEach(() => {
    cookieJar.clear()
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

  it('registers a student, verifies OTP, creates a session, and supports logout/login', async () => {
    const reg = await registerStudent({
      data: {
        email: '2024999001@student.uitm.edu.my',
        name: 'Nadia Hakim',
        password: 'secretpassword',
        campus: 'UiTM Kampus Shah Alam',
      },
    })
    expect(reg.ok).toBe(true)
    if (!reg.ok) return
    expect(reg.devOtp).toMatch(/^\d{6}$/)

    // Unverified login should fail before OTP verification
    const unverifiedLogin = await loginStudent({
      data: {
        email: '2024999001@student.uitm.edu.my',
        password: 'secretpassword',
      },
    })
    expect(unverifiedLogin.ok).toBe(false)

    // Wrong OTP should fail
    const badOtp = await verifyStudentOtp({
      data: { email: reg.email, otp: '000000' },
    })
    expect(badOtp.ok).toBe(false)

    // Correct OTP verifies user and sets session cookie
    const verified = await verifyStudentOtp({
      data: { email: reg.email, otp: reg.devOtp },
    })
    expect(verified.ok).toBe(true)

    const me = await getCurrentUser()
    expect(me).not.toBeNull()
    expect(me?.studentId).toBe('2024999001')
    expect(me?.isVerified).toBe(true)

    // Campus update works while signed in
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
})
