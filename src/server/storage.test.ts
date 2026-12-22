import fs from 'node:fs/promises'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockCreateServerFn } from '../test/testServerEnv'
import type { AuthUser } from './auth'
import { resetRateLimits } from './rateLimit'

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

import {
  deleteLocalAvatar,
  isAllowedAvatarUrl,
  isAllowedGigImageUrl,
  uploadAvatar,
  uploadGigImage,
} from './storage'

const SPACES_ENV_KEYS = [
  'DO_SPACES_KEY',
  'DO_SPACES_SECRET',
  'DO_SPACES_ENDPOINT',
  'DO_SPACES_BUCKET',
  'DO_SPACES_CDN_URL',
] as const

describe('server/storage', () => {
  const createdFiles: string[] = []
  const savedEnv: Record<string, string | undefined> = {}

  for (const key of SPACES_ENV_KEYS) {
    savedEnv[key] = process.env[key]
  }

  beforeEach(() => {
    resetRateLimits()
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    for (const key of SPACES_ENV_KEYS) {
      if (savedEnv[key] === undefined) {
        delete process.env[key]
      } else {
        process.env[key] = savedEnv[key]
      }
    }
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

    expect(res.avatarUrl).toMatch(/^\/uploads\/avatars\/avatar_77_.*\.png$/)
    expect(isAllowedAvatarUrl(res.avatarUrl, 77)).toBe(true)
    expect(isAllowedAvatarUrl(res.avatarUrl, 99)).toBe(false)
    const filename = path.basename(res.avatarUrl)
    const diskPath = path.resolve(
      process.cwd(),
      '.data/uploads/avatars',
      filename,
    )
    createdFiles.push(diskPath)

    const written = await fs.readFile(diskPath)
    expect(written.equals(pngBytes)).toBe(true)

    // Non-owner deleteLocalAvatar must NOT delete another student's avatar
    await deleteLocalAvatar(res.avatarUrl, 99)
    await expect(fs.access(diskPath)).resolves.toBeUndefined()

    await deleteLocalAvatar(res.avatarUrl, 77)
    await expect(fs.access(diskPath)).rejects.toThrow()
  })

  it('uploads and deletes via DigitalOcean Spaces with AWS SigV4 when configured, and falls back locally on error', async () => {
    process.env.DO_SPACES_KEY = 'test-access-key'
    process.env.DO_SPACES_SECRET = 'test-secret-key'
    process.env.DO_SPACES_ENDPOINT = 'sgp1.digitaloceanspaces.com'
    process.env.DO_SPACES_BUCKET = 'uitm-step-media'

    const pngBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
      0x49, 0x48, 0x44, 0x52,
    ])
    const dataUrl = `data:image/png;base64,${pngBytes.toString('base64')}`

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))

    const uploaded = await uploadAvatar({ data: { dataUrl } })
    expect(uploaded.ok).toBe(true)
    if (!uploaded.ok) return

    expect(uploaded.avatarUrl).toMatch(
      /^https:\/\/uitm-step-media\.sgp1\.digitaloceanspaces\.com\/avatars\/avatar_77_.*\.png$/,
    )
    expect(isAllowedAvatarUrl(uploaded.avatarUrl)).toBe(true)
    expect(isAllowedAvatarUrl(uploaded.avatarUrl, 77)).toBe(true)
    expect(isAllowedAvatarUrl(uploaded.avatarUrl, 99)).toBe(false)
    expect(isAllowedAvatarUrl('https://evil.example.com/avatars/avatar_1.png')).toBe(
      false,
    )
    expect(isAllowedGigImageUrl('/uploads/gigs/gig_abc-123.png')).toBe(true)
    expect(isAllowedGigImageUrl('/images/cat_design.jpg')).toBe(true)
    expect(isAllowedGigImageUrl('https://evil.example.com/pixel.png')).toBe(false)
    expect(
      isAllowedGigImageUrl(
        'https://uitm-step-media.sgp1.digitaloceanspaces.com/gigs/gig_123.png',
      ),
    ).toBe(true)

    const [putUrl, putInit] = fetchSpy.mock.calls[0]
    expect(String(putUrl)).toBe(uploaded.avatarUrl)
    expect((putInit?.method ?? '').toUpperCase()).toBe('PUT')
    const headers = putInit?.headers as Record<string, string>
    expect(headers.Authorization).toMatch(/^AWS4-HMAC-SHA256 Credential=test-access-key\//)
    expect(headers['x-amz-acl']).toBe('public-read')

    await deleteLocalAvatar(uploaded.avatarUrl)
    const [delUrl, delInit] = fetchSpy.mock.calls[1]
    expect(String(delUrl)).toBe(uploaded.avatarUrl)
    expect((delInit?.method ?? '').toUpperCase()).toBe('DELETE')

    // Fallback to local disk if Spaces PUT fails
    fetchSpy.mockResolvedValueOnce(new Response('error', { status: 500 }))
    const fallbackRes = await uploadGigImage({ data: { dataUrl } })
    expect(fallbackRes.ok).toBe(true)
    if (!fallbackRes.ok) return
    expect(fallbackRes.imageUrl).toMatch(/^\/uploads\/gigs\/gig_.*\.png$/)
    createdFiles.push(
      path.resolve(
        process.cwd(),
        '.data/uploads/gigs',
        path.basename(fallbackRes.imageUrl),
      ),
    )
  })
})
