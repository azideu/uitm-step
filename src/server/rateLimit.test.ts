import { beforeEach, describe, expect, it } from 'vitest'
import { checkRateLimit, resetRateLimits } from './rateLimit'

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
})
