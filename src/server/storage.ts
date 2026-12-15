import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireVerifiedStudent } from './guard'

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
const SAFE_AVATAR_URL_RE = /^\/uploads\/avatars\/(avatar_[a-zA-Z0-9_-]+\.(?:jpg|png|webp))$/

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
        error: 'Image signature check failed. Upload a valid JPG, PNG, or WEBP image.',
      }
    }

    const uploadDir = path.resolve(process.cwd(), '.data/uploads/gigs')
    await fs.mkdir(uploadDir, { recursive: true })

    const filename = `gig_${crypto.randomUUID()}.${ext}`
    const targetPath = path.join(uploadDir, filename)
    await fs.writeFile(targetPath, buffer)

    return {
      ok: true as const,
      imageUrl: `/uploads/gigs/${filename}`,
    }
  })

export async function deleteLocalAvatar(avatarUrl: string): Promise<void> {
  const match = SAFE_AVATAR_URL_RE.exec(avatarUrl.trim())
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

    const uploadDir = path.resolve(process.cwd(), '.data/uploads/avatars')
    await fs.mkdir(uploadDir, { recursive: true })

    const filename = `avatar_${crypto.randomUUID()}.${ext}`
    const targetPath = path.join(uploadDir, filename)
    await fs.writeFile(targetPath, buffer)

    return {
      ok: true as const,
      avatarUrl: `/uploads/avatars/${filename}`,
    }
  })
