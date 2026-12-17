const buckets = new Map<string, number[]>()

const PRUNE_THRESHOLD = 1000

function pruneStaleEntries(now: number, maxWindowMs: number): void {
  if (buckets.size < PRUNE_THRESHOLD) return
  for (const [key, timestamps] of buckets.entries()) {
    const active = timestamps.filter((ts) => now - ts < maxWindowMs)
    if (active.length === 0) {
      buckets.delete(key)
    } else {
      buckets.set(key, active)
    }
  }
}

export function checkRateLimit(
  key: string,
  options: { limit: number; windowMs: number; now?: number },
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = options.now ?? Date.now()
  const cutoff = now - options.windowMs

  pruneStaleEntries(now, options.windowMs)

  const existing = buckets.get(key) ?? []
  const active = existing.filter((ts) => ts > cutoff)

  if (active.length >= options.limit) {
    const oldest = active[0] ?? now
    const retryAfterMs = Math.max(1000, oldest + options.windowMs - now)
    buckets.set(key, active)
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.ceil(retryAfterMs / 1000),
    }
  }

  active.push(now)
  buckets.set(key, active)
  return {
    allowed: true,
    remaining: Math.max(0, options.limit - active.length),
    retryAfterSec: 0,
  }
}

export function resetRateLimits(): void {
  buckets.clear()
}
