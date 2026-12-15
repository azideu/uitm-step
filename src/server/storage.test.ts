import fs from 'node:fs/promises'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockCreateServerFn } from '../test/testServerEnv'
import type { AuthUser } from './auth'

let mockCurrentUser: AuthUser | null = {
  userId: 77,
  studentId: '2024777777',
  name: 'Upload Tester',
  email: '2024777777@student.uitm.edu.my',
  campus: 'UiTM Kampus Shah Alam',
  role: 'student',
  isVerified: true,
  profilePicture: null,
  bio: null,
}

vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => mockCreateServerFn(),
}))

vi.mock('./auth', () => ({
  getCurrentUser: async () => mockCurrentUser,
}))

import { deleteLocalAvatar, uploadAvatar, uploadGigImage } from './storage'

describe('server/storage', () => {
  const createdFiles: string[] = []

  afterEach(async () => {
    for (const file of createdFiles.splice(0)) {
      await fs.rm(file, { force: true })
    }
  })

  it('accepts a valid PNG data URL, writes the file, and returns its URL', async () => {
    // Minimal 16-byte buffer with valid PNG signature header
    const pngBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
      0x49, 0x48, 0x44, 0x52,
    ])
    const dataUrl = `data:image/png;base64,${pngBytes.toString('base64')}`

    const res = await uploadGigImage({ data: { dataUrl } })
    expect(res.ok).toBe(true)
    if (!res.ok) return

    expect(res.imageUrl).toMatch(/^\/uploads\/gigs\/gig_.*\.png$/)
    const filename = path.basename(res.imageUrl)
    const diskPath = path.resolve(process.cwd(), '.data/uploads/gigs', filename)
    createdFiles.push(diskPath)

    const written = await fs.readFile(diskPath)
    expect(written.equals(pngBytes)).toBe(true)
  })

  it('rejects unsupported MIME types and spoofed magic bytes', async () => {
    const fakeSvg = `data:image/svg+xml;base64,${Buffer.from('<svg></svg>').toString('base64')}`
    const badMime = await uploadGigImage({ data: { dataUrl: fakeSvg } })
    expect(badMime.ok).toBe(false)

    const spoofedPng = `data:image/png;base64,${Buffer.from('not-a-real-png-file-at-all').toString('base64')}`
    const badSig = await uploadGigImage({ data: { dataUrl: spoofedPng } })
    expect(badSig.ok).toBe(false)
  })

  it('uploads a valid avatar PNG and cleans it up with deleteLocalAvatar', async () => {
    const pngBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
      0x49, 0x48, 0x44, 0x52,
    ])
    const dataUrl = `data:image/png;base64,${pngBytes.toString('base64')}`

    const res = await uploadAvatar({ data: { dataUrl } })
    expect(res.ok).toBe(true)
    if (!res.ok) return

    expect(res.avatarUrl).toMatch(/^\/uploads\/avatars\/avatar_.*\.png$/)
    const filename = path.basename(res.avatarUrl)
    const diskPath = path.resolve(
      process.cwd(),
      '.data/uploads/avatars',
      filename,
    )
    createdFiles.push(diskPath)

    const written = await fs.readFile(diskPath)
    expect(written.equals(pngBytes)).toBe(true)

    await deleteLocalAvatar(res.avatarUrl)
    await expect(fs.access(diskPath)).rejects.toThrow()
  })
})
