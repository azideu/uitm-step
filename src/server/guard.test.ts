import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser } from './auth'

const getCurrentUserMock = vi.fn<() => Promise<AuthUser | null>>()

vi.mock('./auth', () => ({
  getCurrentUser: () => getCurrentUserMock(),
}))

import {
  requireAdmin,
  requireBannedUser,
  requireVerifiedStudent,
} from './guard'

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

  it('rejects verified student accounts without a selected campus', async () => {
    getCurrentUserMock.mockResolvedValue({ ...BASE_USER, campus: '' })
    const res = await requireVerifiedStudent()
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toMatch(/campus/i)
  })

  it('allows verified student users', async () => {
    getCurrentUserMock.mockResolvedValue(BASE_USER)
    const res = await requireVerifiedStudent()
    expect(res).toEqual({ ok: true, user: BASE_USER })
  })
})

describe('requireAdmin', () => {
  beforeEach(() => {
    getCurrentUserMock.mockReset()
  })

  it('rejects unauthenticated requests', async () => {
    getCurrentUserMock.mockResolvedValue(null)
    const res = await requireAdmin()
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toMatch(/administrator account/i)
  })

  it('rejects banned users', async () => {
    getCurrentUserMock.mockResolvedValue({ ...BASE_USER, role: 'banned' })
    const res = await requireAdmin()
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toMatch(/suspended/i)
  })

  it('rejects unverified admin accounts', async () => {
    getCurrentUserMock.mockResolvedValue({
      ...BASE_USER,
      role: 'admin',
      isVerified: false,
    })
    const res = await requireAdmin()
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toMatch(/not verified/i)
  })

  it('rejects student accounts', async () => {
    getCurrentUserMock.mockResolvedValue(BASE_USER)
    const res = await requireAdmin()
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toMatch(/Administrator access/i)
  })

  it('allows verified admin accounts', async () => {
    const adminUser: AuthUser = { ...BASE_USER, role: 'admin' }
    getCurrentUserMock.mockResolvedValue(adminUser)
    const res = await requireAdmin()
    expect(res).toEqual({ ok: true, user: adminUser })
  })
})

describe('requireBannedUser', () => {
  beforeEach(() => {
    getCurrentUserMock.mockReset()
  })

  it('rejects unauthenticated requests', async () => {
    getCurrentUserMock.mockResolvedValue(null)
    const res = await requireBannedUser()
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toMatch(/Sign in/i)
  })

  it('rejects non-banned student and admin accounts', async () => {
    getCurrentUserMock.mockResolvedValue(BASE_USER)
    const studentRes = await requireBannedUser()
    expect(studentRes.ok).toBe(false)
    if (!studentRes.ok) expect(studentRes.error).toMatch(/suspended accounts/i)

    getCurrentUserMock.mockResolvedValue({ ...BASE_USER, role: 'admin' })
    const adminRes = await requireBannedUser()
    expect(adminRes.ok).toBe(false)
  })

  it('allows banned users', async () => {
    const bannedUser: AuthUser = { ...BASE_USER, role: 'banned' }
    getCurrentUserMock.mockResolvedValue(bannedUser)
    const res = await requireBannedUser()
    expect(res).toEqual({ ok: true, user: bannedUser })
  })
})
