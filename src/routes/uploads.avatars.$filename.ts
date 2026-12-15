import fs from 'node:fs/promises'
import path from 'node:path'
import { createFileRoute } from '@tanstack/react-router'

const SAFE_FILENAME_RE = /^avatar_[a-zA-Z0-9_-]+\.(jpg|png|webp)$/

const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}

export const Route = createFileRoute('/uploads/avatars/$filename')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const filename = params.filename
        if (!SAFE_FILENAME_RE.test(filename)) {
          return new Response('Invalid filename', { status: 400 })
        }

        const ext = filename.split('.').pop()?.toLowerCase() ?? ''
        const contentType = MIME_BY_EXT[ext]
        if (!contentType) {
          return new Response('Unsupported type', { status: 400 })
        }

        const uploadDir = path.resolve(process.cwd(), '.data/uploads/avatars')
        const targetPath = path.resolve(uploadDir, filename)
        if (!targetPath.startsWith(uploadDir + path.sep)) {
          return new Response('Forbidden', { status: 403 })
        }

        try {
          const data = await fs.readFile(targetPath)
          return new Response(new Uint8Array(data), {
            status: 200,
            headers: {
              'Content-Type': contentType,
              'Cache-Control': 'public, max-age=31536000, immutable',
            },
          })
        } catch {
          return new Response('Not Found', { status: 404 })
        }
      },
    },
  },
})
