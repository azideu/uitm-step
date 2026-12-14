import { describe, expect, it } from 'vitest'
import { containsUnsafeContent, REPORT_REASONS } from './ChatDialogs'

describe('ChatDialogs safety helpers', () => {
  describe('containsUnsafeContent', () => {
    it('flags external URLs', () => {
      expect(containsUnsafeContent('Check https://example.com/brief')).toBe(
        true,
      )
      expect(containsUnsafeContent('See http://pay.me/123')).toBe(true)
      expect(containsUnsafeContent('Go to www.external-site.com')).toBe(true)
    })

    it('flags off-platform messaging keywords', () => {
      expect(containsUnsafeContent('PM me on WhatsApp please')).toBe(true)
      expect(containsUnsafeContent('Add my Telegram @student')).toBe(true)
      expect(containsUnsafeContent('wa.me/60123456789')).toBe(true)
      expect(containsUnsafeContent('t.me/myhandle')).toBe(true)
      expect(containsUnsafeContent('Join discord.gg/abc123')).toBe(true)
    })

    it('flags phone number patterns', () => {
      expect(containsUnsafeContent('Call me at 012-345 6789')).toBe(true)
      expect(containsUnsafeContent('My number is +60198765432')).toBe(true)
      expect(containsUnsafeContent('01112345678')).toBe(true)
    })

    it('allows normal campus project messages and RM prices', () => {
      expect(
        containsUnsafeContent('Can we meet at PTAR Shah Alam at 3pm?'),
      ).toBe(false)
      expect(
        containsUnsafeContent('Budget is RM 45 for 2 revision rounds.'),
      ).toBe(false)
      expect(containsUnsafeContent('Order #1024 looks great, thanks!')).toBe(
        false,
      )
    })
  })

  it('exposes all 6 report reasons matching the DB enum', () => {
    expect(REPORT_REASONS.map((r) => r.value)).toEqual([
      'scam',
      'fake_payment_proof',
      'non_delivery',
      'harassment',
      'inappropriate_content',
      'other',
    ])
  })
})
