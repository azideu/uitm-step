import bcrypt from 'bcryptjs'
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

import { getAdminDashboardData } from './admin'
import { loginStudent } from './auth'
import { submitFeedback } from './feedback'

describe('server/feedback', () => {
  beforeAll(async () => {
    testDbHandle = await createInMemoryTestDb({ seed: false })
    const pw = await bcrypt.hash('password', 10)
    await testDbHandle.db.insert(schema.users).values({
      studentId: '2024000001',
      name: 'Admin Alpha',
      email: '2024000001@student.uitm.edu.my',
      password: pw,
      campus: 'UiTM Kampus Kuala Terengganu Cendering',
      role: 'admin',
      isVerified: true,
    })
  })

  afterAll(async () => {
    await testDbHandle.close()
  })

  beforeEach(() => {
    cookieJar.clear()
  })

  it('inserts valid feedback with normalized campus and surfaces it in admin dashboard', async () => {
    const res = await submitFeedback({
      data: {
        name: "Ahmad 'Ali",
        email: '2024123456@STUDENT.UITM.EDU.MY',
        phone: '012-345 6789',
        campus: 'Shah Alam',
        nature: 'Suggestion',
        message: 'Could we add a quick filter for presentation slide gigs?',
      },
    })

    expect(res.ok).toBe(true)
    expect(res.feedbackId).toBeGreaterThan(0)
    expect(res.nature).toBe('Suggestion')
    expect(res.createdAt).toBeTruthy()

    const [row] = await testDbHandle.db
      .select()
      .from(schema.feedback)
      .where(eq(schema.feedback.id, res.feedbackId))
    expect(row.email).toBe('2024123456@student.uitm.edu.my')
    expect(row.campus).toBe('UiTM Shah Alam')
    expect(row.nature).toBe('Suggestion')

    // Visible in admin dashboard feedback inbox
    await loginStudent({
      data: {
        email: '2024000001@student.uitm.edu.my',
        password: 'password',
      },
    })
    const adminData = await getAdminDashboardData()
    expect(adminData.status).toBe('ok')
    if (adminData.status === 'ok') {
      expect(
        adminData.data.feedbacks.some(
          (f) => f.id === res.feedbackId && f.campus === 'UiTM Shah Alam',
        ),
      ).toBe(true)
    }
  })

  it('rejects non-UiTM email, invalid phone, unknown campus, invalid nature, and out-of-range messages', async () => {
    const base = {
      name: 'Nur Aina',
      email: '2024123456@student.uitm.edu.my',
      phone: '011-1234 5678',
      campus: 'UiTM Kampus Puncak Alam',
      nature: 'Compliment' as const,
      message: 'Helpful campus filtering across Selangor branches.',
    }

    await expect(
      submitFeedback({ data: { ...base, email: 'user@gmail.com' } }),
    ).rejects.toThrow(/student\.uitm\.edu\.my/i)

    await expect(
      submitFeedback({ data: { ...base, phone: '0123456789' } }),
    ).rejects.toThrow(/Malaysian mobile/i)

    await expect(
      submitFeedback({ data: { ...base, campus: 'Unknown Campus' } }),
    ).rejects.toThrow(/valid UiTM campus/i)

    await expect(
      submitFeedback({
        data: { ...base, nature: 'Bug' as any },
      }),
    ).rejects.toThrow(/valid feedback category/i)

    await expect(
      submitFeedback({ data: { ...base, message: 'Too short' } }),
    ).rejects.toThrow(/at least 10 characters/i)

    await expect(
      submitFeedback({ data: { ...base, message: 'x'.repeat(501) } }),
    ).rejects.toThrow(/500 characters/i)
  })
})
