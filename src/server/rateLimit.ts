import { getRequestIP } from '@tanstack/react-start/server'

interface RateLimitBucket {
  windowMs: number
  timestamps: number[]
}

const buckets = new Map<string, RateLimitBucket>()

const PRUNE_THRESHOLD = 1000
export const MAX_RATE_LIMIT_BUCKETS = 10_000

function pruneStaleEntries(now: number): void {
  if (buckets.size < PRUNE_THRESHOLD) return
  for (const [key, entry] of buckets.entries()) {
    const active = entry.timestamps.filter((ts) => now - ts < entry.windowMs)
    if (active.length === 0) {
      buckets.delete(key)
    } else {
      entry.timestamps = active
    }
  }

  while (buckets.size >= MAX_RATE_LIMIT_BUCKETS) {
    const oldestKey = buckets.keys().next().value
    if (oldestKey === undefined) break
    buckets.delete(oldestKey)
  }
}

export function getClientIp(): string | null {
  try {
    if (typeof getRequestIP !== 'function') return null
    const ip = getRequestIP({ xForwardedFor: true })
    return typeof ip === 'string' && ip.trim() ? ip.trim() : null
  } catch {
    return null
  }
}

export function checkRateLimit(
  key: string,
  options: { limit: number; windowMs: number; now?: number },
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = options.now ?? Date.now()
  const cutoff = now - options.windowMs

  pruneStaleEntries(now)

  const existing = buckets.get(key)
  const active = existing
    ? existing.timestamps.filter((ts) => ts > cutoff)
    : []

  if (active.length >= options.limit) {
    const oldest = active[0] ?? now
    const retryAfterMs = Math.max(1000, oldest + options.windowMs - now)
    buckets.set(key, { windowMs: options.windowMs, timestamps: active })
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.ceil(retryAfterMs / 1000),
    }
  }

  active.push(now)
  buckets.set(key, { windowMs: options.windowMs, timestamps: active })
  return {
    allowed: true,
    remaining: Math.max(0, options.limit - active.length),
    retryAfterSec: 0,
  }
}

export function checkIpAndKeyRateLimit(options: {
  key: string
  limit: number
  windowMs: number
  ipPrefix: string
  ipLimit: number
  ipWindowMs?: number
  now?: number
}): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const ip = getClientIp()
  if (ip) {
    const ipRate = checkRateLimit(`${options.ipPrefix}:${ip}`, {
      limit: options.ipLimit,
      windowMs: options.ipWindowMs ?? options.windowMs,
      now: options.now,
    })
    if (!ipRate.allowed) {
      return ipRate
    }
  }

  return checkRateLimit(options.key, {
    limit: options.limit,
    windowMs: options.windowMs,
    now: options.now,
  })
}

export function resetRateLimits(): void {
  buckets.clear()
}
