import crypto from 'node:crypto'
import { setCookie } from '@tanstack/react-start/server'
import { getDb, schema } from '../db'

export const SESSION_COOKIE_NAME = 'uitm_step_session'
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 // 24 hours

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim() || ''
  if (process.env.NODE_ENV === 'production' && secret.length < 32) {
    throw new Error(
      'SESSION_SECRET must be configured (>= 32 characters) in production.',
    )
  }
  return secret
}

export function signSessionToken(sessionId: string): string {
  const secret = getSessionSecret()
  if (!secret) return sessionId
  const sig = crypto
    .createHmac('sha256', secret)
    .update(sessionId)
    .digest('hex')
  return `${sessionId}.${sig}`
}

export function verifySessionToken(rawCookie: string): string | null {
  const secret = getSessionSecret()
  if (!secret) {
    return rawCookie.includes('.') ? rawCookie.split('.')[0] : rawCookie
  }

  const dotIdx = rawCookie.indexOf('.')
  if (dotIdx <= 0) return null

  const sessionId = rawCookie.slice(0, dotIdx)
  const providedHex = rawCookie.slice(dotIdx + 1)
  if (!/^[a-f0-9]+$/i.test(providedHex)) return null

  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(sessionId)
    .digest('hex')

  const providedBuf = Buffer.from(providedHex, 'hex')
  const expectedBuf = Buffer.from(expectedHex, 'hex')
  if (providedBuf.length !== expectedBuf.length) return null

  return crypto.timingSafeEqual(providedBuf, expectedBuf) ? sessionId : null
}

export async function createUserSession(userId: number): Promise<void> {
  const db = await getDb()
  const sessionId = crypto.randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS)

  await db.insert(schema.sessions).values({
    id: sessionId,
    userId,
    data: JSON.stringify({ userId }),
    expiresAt,
  })

  setCookie(SESSION_COOKIE_NAME, signSessionToken(sessionId), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
    secure: process.env.NODE_ENV === 'production',
  })
}
