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

import { getMyBanStatus, submitBanAppeal } from './appeals'
import { loginStudent } from './auth'

describe('server/appeals', () => {
  let studentId: number
  let bannedUserId: number

  beforeAll(async () => {
    testDbHandle = await createInMemoryTestDb({ seed: false })
    const pw = await bcrypt.hash('password', 10)
    const [activeStudent] = await testDbHandle.db
      .insert(schema.users)
      .values({
        studentId: '2024111001',
        name: 'Active Student',
        email: '2024111001@student.uitm.edu.my',
        password: pw,
        campus: 'Shah Alam',
        role: 'student',
        isVerified: true,
      })
      .returning({ userId: schema.users.userId })
    studentId = activeStudent.userId

    const [suspendedStudent] = await testDbHandle.db
      .insert(schema.users)
      .values({
        studentId: '2024111002',
        name: 'Suspended Student',
        email: '2024111002@student.uitm.edu.my',
        password: pw,
        campus: 'Puncak Alam',
        role: 'banned',
        isVerified: true,
      })
      .returning({ userId: schema.users.userId })
    bannedUserId = suspendedStudent.userId
  })

  afterAll(async () => {
    await testDbHandle.close()
  })

  beforeEach(() => {
    cookieJar.clear()
  })

  it('returns unauthenticated when logged out and not_banned for active students', async () => {
    const anon = await getMyBanStatus()
    expect(anon).toEqual({ status: 'unauthenticated' })

    const anonSubmit = await submitBanAppeal({
      data: { content: 'Please reinstate my account right away.' },
    })
    expect(anonSubmit.ok).toBe(false)

    await loginStudent({
      data: {
        email: '2024111001@student.uitm.edu.my',
        password: 'password',
      },
    })
    const activeStatus = await getMyBanStatus()
    expect(activeStatus).toEqual({ status: 'not_banned', role: 'student' })

    const activeSubmit = await submitBanAppeal({
      data: { content: 'Active students should not be able to appeal.' },
    })
    expect(activeSubmit.ok).toBe(false)
    expect(studentId).toBeGreaterThan(0)
  })

  it('validates length, submits one-time appeal, blocks pending/rejected duplicates, and allows re-appeal after prior approval', async () => {
    await loginStudent({
      data: {
        email: '2024111002@student.uitm.edu.my',
        password: 'password',
      },
    })

    const initial = await getMyBanStatus()
    expect(initial.status).toBe('banned')
    if (initial.status === 'banned') {
      expect(initial.appeal).toBeNull()
      expect(initial.user.studentId).toBe('2024111002')
    }

    await expect(
      submitBanAppeal({ data: { content: 'Too short' } }),
    ).rejects.toThrow(/at least 10 characters/i)

    const first = await submitBanAppeal({
      data: {
        content:
          'The buyer confirmed delivery in chat and I accidentally sent the wrong reference number.',
      },
    })
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(first.appeal.status).toBe('pending')

    // Duplicate while pending is blocked
    const dupPending = await submitBanAppeal({
      data: { content: 'Submitting a second time while pending.' },
    })
    expect(dupPending.ok).toBe(false)
    if (!dupPending.ok) expect(dupPending.error).toMatch(/pending appeal/i)

    // Reject appeal -> still blocked permanently
    await testDbHandle.db
      .update(schema.banAppeals)
      .set({ status: 'rejected', adminNote: 'Confirmed fake receipt.' })
      .where(eq(schema.banAppeals.appealId, first.appeal.appealId))

    const afterReject = await getMyBanStatus()
    expect(afterReject.status).toBe('banned')
    if (afterReject.status === 'banned') {
      expect(afterReject.appeal?.status).toBe('rejected')
      expect(afterReject.appeal?.adminNote).toBe('Confirmed fake receipt.')
    }

    const dupRejected = await submitBanAppeal({
      data: { content: 'Trying again after rejection.' },
    })
    expect(dupRejected.ok).toBe(false)
    if (!dupRejected.ok) expect(dupRejected.error).toMatch(/permanent/i)

    // Prior approved appeal followed by a new suspension permits a fresh appeal
    await testDbHandle.db
      .update(schema.banAppeals)
      .set({ status: 'approved', adminNote: 'Reinstated previously.' })
      .where(eq(schema.banAppeals.appealId, first.appeal.appealId))

    const afterPriorApprove = await getMyBanStatus()
    expect(afterPriorApprove.status).toBe('banned')
    if (afterPriorApprove.status === 'banned') {
      expect(afterPriorApprove.appeal).toBeNull()
    }

    const freshAppeal = await submitBanAppeal({
      data: {
        content: 'New appeal for the second suspension with updated context.',
      },
    })
    expect(freshAppeal.ok).toBe(true)
    expect(bannedUserId).toBeGreaterThan(0)
  })
})
