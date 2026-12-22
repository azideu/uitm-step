import fs from 'node:fs'
import fsp from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import { Readable, Transform } from 'node:stream'
import { fileURLToPath } from 'node:url'
import serverEntry from './dist/server/server.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const CLIENT_DIR = path.resolve(__dirname, 'dist/client')
const HOST = process.env.HOST?.trim() || '0.0.0.0'
const PORT = Number.parseInt(process.env.PORT || '3000', 10) || 3000
const IS_PROD = process.env.NODE_ENV === 'production'
const MAX_BODY_BYTES = 10 * 1024 * 1024 // 10 MB (accommodates 5 MB base64 image uploads)
const SAFE_HOST_RE = /^[a-zA-Z0-9.-]+(?::\d{1,5})?$|^\[[0-9a-fA-F:]+\](?::\d{1,5})?$/

function buildContentSecurityPolicy() {
  const imgSources = [
    "'self'",
    'data:',
    'blob:',
    'https://*.digitaloceanspaces.com',
  ]
  const rawCdn = process.env.DO_SPACES_CDN_URL?.trim()
  if (rawCdn) {
    try {
      const origin = new URL(rawCdn).origin
      if (origin && !imgSources.includes(origin)) imgSources.push(origin)
    } catch {
      // Ignore invalid optional CDN URL
    }
  }
  const rawEndpoint = process.env.DO_SPACES_ENDPOINT?.trim()
  const bucket = process.env.DO_SPACES_BUCKET?.trim()
  if (rawEndpoint && bucket) {
    const cleanHost = rawEndpoint.replace(/^https?:\/\//i, '').replace(/\/+$/, '')
    const origin = `https://${bucket}.${cleanHost}`
    if (!imgSources.includes(origin)) imgSources.push(origin)
  }

  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/client",
    "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
    `img-src ${imgSources.join(' ')}`,
    "font-src 'self'",
    "connect-src 'self' https://accounts.google.com",
    'frame-src https://www.youtube.com https://www.youtube-nocookie.com https://accounts.google.com',
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')
}

const CONTENT_SECURITY_POLICY = buildContentSecurityPolicy()

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

function applySecurityHeaders(headers, isHttps) {
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('X-Frame-Options', 'DENY')
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  headers.set('Content-Security-Policy', CONTENT_SECURITY_POLICY)
  if (IS_PROD && isHttps) {
    headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains',
    )
  }
}

async function tryServeStatic(req, res, pathname, isHttps) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return false
  }
  if (!pathname || pathname === '/' || pathname.startsWith('/api/')) {
    return false
  }

  let decoded
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    const headers = new Headers({ 'Content-Type': 'text/plain; charset=utf-8' })
    applySecurityHeaders(headers, isHttps)
    res.writeHead(400, Object.fromEntries(headers.entries()))
    res.end('Bad Request')
    return true
  }

  if (decoded.includes('\0')) {
    const headers = new Headers({ 'Content-Type': 'text/plain; charset=utf-8' })
    applySecurityHeaders(headers, isHttps)
    res.writeHead(400, Object.fromEntries(headers.entries()))
    res.end('Bad Request')
    return true
  }

  const normalized = path.posix.normalize(decoded)
  if (normalized.startsWith('/../') || normalized === '/..') {
    const headers = new Headers({ 'Content-Type': 'text/plain; charset=utf-8' })
    applySecurityHeaders(headers, isHttps)
    res.writeHead(403, Object.fromEntries(headers.entries()))
    res.end('Forbidden')
    return true
  }

  const relativePath = normalized.replace(/^\/+/, '')
  if (!relativePath) return false

  const filePath = path.resolve(CLIENT_DIR, relativePath)
  if (!filePath.startsWith(CLIENT_DIR + path.sep)) {
    const headers = new Headers({ 'Content-Type': 'text/plain; charset=utf-8' })
    applySecurityHeaders(headers, isHttps)
    res.writeHead(403, Object.fromEntries(headers.entries()))
    res.end('Forbidden')
    return true
  }

  let stat
  try {
    stat = await fsp.stat(filePath)
  } catch {
    return false
  }

  if (!stat.isFile()) return false

  const ext = path.extname(filePath).toLowerCase()
  const contentType = MIME_TYPES[ext] || 'application/octet-stream'
  const isImmutable =
    normalized.startsWith('/assets/') || normalized.startsWith('/fonts/')
  const headers = new Headers({
    'Content-Type': contentType,
    'Content-Length': String(stat.size),
    'Cache-Control': isImmutable
      ? 'public, max-age=31536000, immutable'
      : 'public, max-age=3600',
  })
  applySecurityHeaders(headers, isHttps)

  res.writeHead(200, Object.fromEntries(headers.entries()))
  if (req.method === 'HEAD') {
    res.end()
    return true
  }

  await new Promise((resolve, reject) => {
    const stream = fs.createReadStream(filePath)
    stream.on('error', reject)
    stream.on('end', resolve)
    stream.pipe(res)
  })
  return true
}

function createBodySizeGuard(limitBytes) {
  let received = 0
  return new Transform({
    transform(chunk, _encoding, callback) {
      received += chunk.length
      if (received > limitBytes) {
        const err = new Error('Request body exceeds maximum allowed size')
        err.code = 'PAYLOAD_TOO_LARGE'
        callback(err)
        return
      }
      callback(null, chunk)
    },
  })
}

function buildWebRequest(req) {
  const protoHeader = req.headers['x-forwarded-proto']
  const proto =
    typeof protoHeader === 'string' && protoHeader.split(',')[0].trim()
      ? protoHeader.split(',')[0].trim().toLowerCase()
      : 'http'
  const rawHost =
    typeof req.headers.host === 'string' ? req.headers.host.trim() : ''
  const host = SAFE_HOST_RE.test(rawHost) ? rawHost : `${HOST}:${PORT}`
  const url = `${proto}://${host}${req.url || '/'}`

  const headers = new Headers()
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue
    if (Array.isArray(value)) {
      for (const item of value) headers.append(key, item)
    } else {
      headers.set(key, value)
    }
  }
  if (!headers.has('x-forwarded-for') && req.socket?.remoteAddress) {
    headers.set('x-forwarded-for', req.socket.remoteAddress)
  }

  const method = req.method || 'GET'
  const hasBody = method !== 'GET' && method !== 'HEAD'
  const init = {
    method,
    headers,
    ...(hasBody
      ? {
          body: Readable.toWeb(req.pipe(createBodySizeGuard(MAX_BODY_BYTES))),
          duplex: 'half',
        }
      : {}),
  }

  return { request: new Request(url, init), isHttps: proto === 'https' }
}

const server = http.createServer(async (req, res) => {
  try {
    const rawUrl = req.url || '/'
    const qIdx = rawUrl.indexOf('?')
    const rawPathname = qIdx >= 0 ? rawUrl.slice(0, qIdx) : rawUrl
    const protoHeader = req.headers['x-forwarded-proto']
    const isHttps =
      typeof protoHeader === 'string' &&
      protoHeader.split(',')[0].trim().toLowerCase() === 'https'

    const servedStatic = await tryServeStatic(req, res, rawPathname, isHttps)
    if (servedStatic) return

    const contentLengthHeader = req.headers['content-length']
    if (contentLengthHeader) {
      const contentLength = Number(contentLengthHeader)
      if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
        const headers = new Headers({
          'Content-Type': 'text/plain; charset=utf-8',
        })
        applySecurityHeaders(headers, isHttps)
        res.writeHead(413, Object.fromEntries(headers.entries()))
        res.end('Payload Too Large')
        return
      }
    }

    const { request } = buildWebRequest(req)
    const response = await serverEntry.fetch(request)

    const outHeaders = new Headers(response.headers)
    applySecurityHeaders(outHeaders, isHttps)

    const setCookies =
      typeof outHeaders.getSetCookie === 'function'
        ? outHeaders.getSetCookie()
        : []
    const nodeHeaders = {}
    outHeaders.forEach((value, key) => {
      if (key.toLowerCase() === 'set-cookie') return
      nodeHeaders[key] = value
    })
    if (setCookies.length > 0) {
      nodeHeaders['set-cookie'] = setCookies
    }

    res.writeHead(response.status, nodeHeaders)
    if (!response.body || req.method === 'HEAD') {
      res.end()
      return
    }

    await new Promise((resolve, reject) => {
      const nodeStream = Readable.fromWeb(response.body)
      nodeStream.on('error', reject)
      nodeStream.on('end', resolve)
      nodeStream.pipe(res)
    })
  } catch (err) {
    const isPayloadTooLarge =
      err &&
      typeof err === 'object' &&
      (err.code === 'PAYLOAD_TOO_LARGE' ||
        err.cause?.code === 'PAYLOAD_TOO_LARGE')
    if (isPayloadTooLarge) {
      if (!res.headersSent) {
        res.writeHead(413, {
          'Content-Type': 'text/plain; charset=utf-8',
          'X-Content-Type-Options': 'nosniff',
          'X-Frame-Options': 'DENY',
          'Content-Security-Policy': CONTENT_SECURITY_POLICY,
        })
        res.end('Payload Too Large')
      } else if (!res.writableEnded) {
        res.end()
      }
      return
    }
    console.error('[uitm-step server] request error:', err)
    if (!res.headersSent) {
      res.writeHead(500, {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
      })
      res.end('Internal Server Error')
    } else if (!res.writableEnded) {
      res.end()
    }
  }
})

server.listen(PORT, HOST, () => {
  console.log(`[uitm-step] listening on http://${HOST}:${PORT}`)
})

function shutdown(signal) {
  console.log(`[uitm-step] received ${signal}, shutting down...`)
  server.close(() => {
    process.exit(0)
  })
  setTimeout(() => {
    process.exit(1)
  }, 10_000).unref()
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
