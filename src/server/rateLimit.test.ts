import { beforeEach, describe, expect, it } from 'vitest'
import {
  checkRateLimit,
  MAX_RATE_LIMIT_BUCKETS,
  resetRateLimits,
} from './rateLimit'

describe('server/rateLimit', () => {
  beforeEach(() => {
    resetRateLimits()
  })

  it('allows requests within the window and blocks when exceeding limit', () => {
    const now = 1_000_000
    expect(
      checkRateLimit('login:test@student.uitm.edu.my', {
        limit: 2,
        windowMs: 60_000,
        now,
      }),
    ).toEqual({ allowed: true, remaining: 1, retryAfterSec: 0 })

    expect(
      checkRateLimit('login:test@student.uitm.edu.my', {
        limit: 2,
        windowMs: 60_000,
        now: now + 500,
      }),
    ).toEqual({ allowed: true, remaining: 0, retryAfterSec: 0 })

    const blocked = checkRateLimit('login:test@student.uitm.edu.my', {
      limit: 2,
      windowMs: 60_000,
      now: now + 10_000,
    })
    expect(blocked.allowed).toBe(false)
    expect(blocked.retryAfterSec).toBe(50)

    // Independent keys are unaffected
    expect(
      checkRateLimit('login:other@student.uitm.edu.my', {
        limit: 2,
        windowMs: 60_000,
        now: now + 10_000,
      }).allowed,
    ).toBe(true)

    // Window slides open once oldest timestamp expires
    expect(
      checkRateLimit('login:test@student.uitm.edu.my', {
        limit: 2,
        windowMs: 60_000,
        now: now + 60_001,
      }).allowed,
    ).toBe(true)
  })

  it('preserves long-window buckets when shorter-window keys trigger pruning and caps bucket count', () => {
    const now = 2_000_000

    // Exhaust a 10-minute reset bucket
    expect(
      checkRateLimit('reset-submit:victim@student.uitm.edu.my', {
        limit: 2,
        windowMs: 600_000,
        now,
      }).allowed,
    ).toBe(true)
    expect(
      checkRateLimit('reset-submit:victim@student.uitm.edu.my', {
        limit: 2,
        windowMs: 600_000,
        now: now + 1000,
      }).allowed,
    ).toBe(true)

    // Trigger pruning using > 1000 short-window (60s) keys after 2 minutes
    const later = now + 120_000
    for (let i = 0; i < 1100; i += 1) {
      checkRateLimit(`login:spray-${i}@student.uitm.edu.my`, {
        limit: 5,
        windowMs: 60_000,
        now: later,
      })
    }

    // The 10-minute bucket must STILL be blocked
    const stillBlocked = checkRateLimit('reset-submit:victim@student.uitm.edu.my', {
      limit: 2,
      windowMs: 600_000,
      now: later,
    })
    expect(stillBlocked.allowed).toBe(false)
    expect(stillBlocked.retryAfterSec).toBeGreaterThan(400)

    // Filling past MAX_RATE_LIMIT_BUCKETS should evict without throwing
    for (let i = 0; i < MAX_RATE_LIMIT_BUCKETS + 25; i += 1) {
      checkRateLimit(`cap-${i}`, {
        limit: 1,
        windowMs: 600_000,
        now: later,
      })
    }
    expect(
      checkRateLimit('cap-final', {
        limit: 1,
        windowMs: 600_000,
        now: later,
      }).allowed,
    ).toBe(true)
  })
})
