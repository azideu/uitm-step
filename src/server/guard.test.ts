import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser } from './auth'

const getCurrentUserMock = vi.fn<() => Promise<AuthUser | null>>()

vi.mock('./auth', () => ({
  getCurrentUser: () => getCurrentUserMock(),
}))

import { requireVerifiedStudent } from './guard'

const BASE_USER: AuthUser = {
  userId: 10,
  studentId: '2024000010',
  name: 'Aina Sofea',
  email: '2024000010@student.uitm.edu.my',
  campus: 'UiTM Kampus Shah Alam',
  role: 'student',
  isVerified: true,
  profilePicture: null,
  bio: null,
}

describe('requireVerifiedStudent', () => {
  beforeEach(() => {
    getCurrentUserMock.mockReset()
  })

  it('rejects unauthenticated requests', async () => {
    getCurrentUserMock.mockResolvedValue(null)
    const res = await requireVerifiedStudent()
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toMatch(/Sign in/i)
  })

  it('rejects banned users', async () => {
    getCurrentUserMock.mockResolvedValue({ ...BASE_USER, role: 'banned' })
    const res = await requireVerifiedStudent()
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toMatch(/suspended/i)
  })

  it('rejects unverified users', async () => {
    getCurrentUserMock.mockResolvedValue({ ...BASE_USER, isVerified: false })
    const res = await requireVerifiedStudent()
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toMatch(/not verified/i)
  })

  it('rejects non-student roles (admin)', async () => {
    getCurrentUserMock.mockResolvedValue({ ...BASE_USER, role: 'admin' })
    const res = await requireVerifiedStudent()
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toMatch(/verified student/i)
  })

  it('allows verified student users', async () => {
    getCurrentUserMock.mockResolvedValue(BASE_USER)
    const res = await requireVerifiedStudent()
    expect(res).toEqual({ ok: true, user: BASE_USER })
  })
})
