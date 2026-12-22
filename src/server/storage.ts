import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireVerifiedStudent } from './guard'
import { checkRateLimit } from './rateLimit'
import {
  deleteObjectFromSpaces,
  getSpacesConfig,
  isConfiguredSpacesAvatarUrl,
  isConfiguredSpacesGigUrl,
  uploadObjectToSpaces,
} from './spaces'

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
const SAFE_AVATAR_URL_RE =
  /^\/uploads\/avatars\/(avatar_[a-zA-Z0-9_-]+\.(?:jpg|png|webp))$/
const OWNED_AVATAR_URL_RE =
  /^\/uploads\/avatars\/(avatar_(\d+)_[a-zA-Z0-9_-]+\.(?:jpg|png|webp))$/
const SAFE_GIG_IMAGE_URL_RE =
  /^\/uploads\/gigs\/gig_[a-zA-Z0-9_-]+\.(?:jpg|png|webp)$/
const SAFE_STATIC_IMAGE_URL_RE =
  /^\/images\/[a-zA-Z0-9_.-]+\.(?:jpg|jpeg|png|webp|svg)$/

const MIME_BY_EXT: Record<'jpg' | 'png' | 'webp', string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}

export function isAllowedAvatarUrl(
  url: string,
  ownerUserId?: number,
): boolean {
  const trimmed = url.trim()
  if (ownerUserId !== undefined) {
    const ownedMatch = OWNED_AVATAR_URL_RE.exec(trimmed)
    if (ownedMatch && Number(ownedMatch[2]) === ownerUserId) {
      return true
    }
    return isConfiguredSpacesAvatarUrl(trimmed, ownerUserId)
  }
  return (
    SAFE_AVATAR_URL_RE.test(trimmed) || isConfiguredSpacesAvatarUrl(trimmed)
  )
}

export function isAllowedGigImageUrl(url: string): boolean {
  const trimmed = url.trim()
  if (SAFE_GIG_IMAGE_URL_RE.test(trimmed)) return true
  if (SAFE_STATIC_IMAGE_URL_RE.test(trimmed) && !trimmed.includes('..')) {
    return true
  }
  return isConfiguredSpacesGigUrl(trimmed)
}

function detectImageExtension(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buffer.byteLength < 12) return null

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg'
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png'
  }

  // WebP: "RIFF" ... "WEBP"
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp'
  }

  return null
}

export const uploadGigImage = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      dataUrl: z.string().min(32).max(8_000_000),
    }),
  )
  .handler(async ({ data }) => {
    const auth = await requireVerifiedStudent()
    if (!auth.ok) {
      return { ok: false as const, error: auth.error }
    }

    const rate = checkRateLimit(`upload:${auth.user.userId}`, {
      limit: 20,
      windowMs: 600_000,
    })
    if (!rate.allowed) {
      return {
        ok: false as const,
        error: `Upload limit reached. Try again in ${rate.retryAfterSec}s.`,
      }
    }

    const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(
      data.dataUrl.trim(),
    )
    if (!match) {
      return {
        ok: false as const,
        error: 'Unsupported image format. Upload a JPG, PNG, or WEBP file.',
      }
    }

    const buffer = Buffer.from(match[2], 'base64')
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_UPLOAD_BYTES) {
      return {
        ok: false as const,
        error: 'Cover image exceeds the 5 MB limit after compression.',
      }
    }

    const ext = detectImageExtension(buffer)
    if (!ext) {
      return {
        ok: false as const,
        error:
          'Image signature check failed. Upload a valid JPG, PNG, or WEBP image.',
      }
    }

    const filename = `gig_${crypto.randomUUID()}.${ext}`

    if (getSpacesConfig()) {
      const spacesUrl = await uploadObjectToSpaces({
        key: `gigs/${filename}`,
        body: buffer,
        contentType: MIME_BY_EXT[ext],
      })
      if (spacesUrl) {
        return {
          ok: true as const,
          imageUrl: spacesUrl,
        }
      }
    }

    const uploadDir = path.resolve(process.cwd(), '.data/uploads/gigs')
    await fs.mkdir(uploadDir, { recursive: true })

    const targetPath = path.join(uploadDir, filename)
    await fs.writeFile(targetPath, buffer)

    return {
      ok: true as const,
      imageUrl: `/uploads/gigs/${filename}`,
    }
  })

export async function deleteLocalAvatar(
  avatarUrl: string,
  ownerUserId?: number,
): Promise<void> {
  const trimmed = avatarUrl.trim()
  if (ownerUserId !== undefined && !isAllowedAvatarUrl(trimmed, ownerUserId)) {
    return
  }

  if (isConfiguredSpacesAvatarUrl(trimmed, ownerUserId)) {
    await deleteObjectFromSpaces(trimmed)
    return
  }

  const match = SAFE_AVATAR_URL_RE.exec(trimmed)
  if (!match) return
  const uploadDir = path.resolve(process.cwd(), '.data/uploads/avatars')
  const targetPath = path.resolve(uploadDir, match[1])
  if (!targetPath.startsWith(uploadDir + path.sep)) return
  try {
    await fs.unlink(targetPath)
  } catch {
    // File may already have been deleted
  }
}

export const uploadAvatar = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      dataUrl: z.string().min(32).max(8_000_000),
    }),
  )
  .handler(async ({ data }) => {
    const auth = await requireVerifiedStudent()
    if (!auth.ok) {
      return { ok: false as const, error: auth.error }
    }

    const rate = checkRateLimit(`upload:${auth.user.userId}`, {
      limit: 20,
      windowMs: 600_000,
    })
    if (!rate.allowed) {
      return {
        ok: false as const,
        error: `Upload limit reached. Try again in ${rate.retryAfterSec}s.`,
      }
    }

    const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(
      data.dataUrl.trim(),
    )
    if (!match) {
      return {
        ok: false as const,
        error: 'Unsupported image format. Upload a JPG, PNG, or WEBP file.',
      }
    }

    const buffer = Buffer.from(match[2], 'base64')
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_UPLOAD_BYTES) {
      return {
        ok: false as const,
        error: 'Profile photo exceeds the 5 MB limit.',
      }
    }

    const ext = detectImageExtension(buffer)
    if (!ext) {
      return {
        ok: false as const,
        error:
          'Image signature check failed. Upload a valid JPG, PNG, or WEBP photo.',
      }
    }

    const filename = `avatar_${auth.user.userId}_${crypto.randomUUID()}.${ext}`

    if (getSpacesConfig()) {
      const spacesUrl = await uploadObjectToSpaces({
        key: `avatars/${filename}`,
        body: buffer,
        contentType: MIME_BY_EXT[ext],
      })
      if (spacesUrl) {
        return {
          ok: true as const,
          avatarUrl: spacesUrl,
        }
      }
    }

    const uploadDir = path.resolve(process.cwd(), '.data/uploads/avatars')
    await fs.mkdir(uploadDir, { recursive: true })

    const targetPath = path.join(uploadDir, filename)
    await fs.writeFile(targetPath, buffer)

    return {
      ok: true as const,
      avatarUrl: `/uploads/avatars/${filename}`,
    }
  })
