import { describe, expect, it } from 'vitest'
import {
  CAMPUS_STATES,
  extractStudentId,
  extractYouTubeVideoId,
  formatMalaysiaPhone,
  formatRm,
  getCampusCode,
  getCampusMatchValues,
  getTagFallbackImage,
  GIG_CATEGORIES,
  isUitmStudentEmail,
  isValidMalaysiaPhone,
  resolveCampusValue,
  shortCampusName,
  UITM_CAMPUSES,
} from './uitm'

describe('uitm utilities', () => {
  it('lists all 34 UiTM campuses with unique codes and states', () => {
    expect(UITM_CAMPUSES).toHaveLength(34)
    const codes = new Set(UITM_CAMPUSES.map((c) => c.code))
    expect(codes.size).toBe(34)
    expect(CAMPUS_STATES.length).toBeGreaterThanOrEqual(12)
    expect(GIG_CATEGORIES.map((c) => c.value)).toEqual([
      'Tech',
      'Creative',
      'Writing',
      'Education',
      'Admin',
      'Other',
    ])
  })

  describe('extractYouTubeVideoId', () => {
    it('extracts 11-character IDs from watch, short, embed, and shorts URLs', () => {
      expect(
        extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
      ).toBe('dQw4w9WgXcQ')
      expect(extractYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=42')).toBe(
        'dQw4w9WgXcQ',
      )
      expect(
        extractYouTubeVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ'),
      ).toBe('dQw4w9WgXcQ')
      expect(
        extractYouTubeVideoId('https://youtube.com/shorts/dQw4w9WgXcQ'),
      ).toBe('dQw4w9WgXcQ')
      expect(
        extractYouTubeVideoId(
          'https://www.youtube-nocookie.com/embed/abc_123-XYZ',
        ),
      ).toBe('abc_123-XYZ')
    })

    it('rejects non-YouTube URLs, malformed IDs, and empty values', () => {
      expect(extractYouTubeVideoId('')).toBeNull()
      expect(extractYouTubeVideoId(null)).toBeNull()
      expect(extractYouTubeVideoId(undefined)).toBeNull()
      expect(extractYouTubeVideoId('https://vimeo.com/123456789')).toBeNull()
      expect(
        extractYouTubeVideoId('https://www.youtube.com/watch?v=short'),
      ).toBeNull()
      expect(extractYouTubeVideoId('not a url')).toBeNull()
    })
  })

  describe('campus helpers', () => {
    it('shortens UiTM campus names and falls back to Shah Alam', () => {
      expect(shortCampusName('UiTM Kampus Shah Alam')).toBe('Shah Alam')
      expect(shortCampusName('UiTM Shah Alam')).toBe('Shah Alam')
      expect(shortCampusName('UiTM Kampus Samarahan 2')).toBe('Samarahan 2')
      expect(shortCampusName(null)).toBe('Shah Alam')
      expect(shortCampusName('')).toBe('Shah Alam')
    })

    it('resolves canonical 3-letter campus codes', () => {
      expect(getCampusCode('UiTM Kampus Shah Alam')).toBe('SHA')
      expect(getCampusCode('Puncak Alam')).toBe('PAL')
      expect(getCampusCode('UiTM Kampus Mukah')).toBe('MKH')
      expect(getCampusCode(undefined)).toBe('SHA')
      expect(getCampusCode('Custom Branch')).toBe('CUS')
    })

    it('returns normalized campus match values including Kuala Terengganu alias', () => {
      expect(getCampusMatchValues('')).toEqual([])
      const shaMatches = getCampusMatchValues('UiTM Kampus Shah Alam')
      expect(shaMatches).toContain('uitm kampus shah alam')
      expect(shaMatches).toContain('shah alam')

      const ktcMatches = getCampusMatchValues('Kuala Terengganu')
      expect(ktcMatches).toContain('kuala terengganu')
      expect(ktcMatches).toContain('uitm kampus kuala terengganu cendering')
    })
  })

  describe('student email & ID validation', () => {
    it('extracts 10-digit student IDs from emails', () => {
      expect(extractStudentId('2024123456@student.uitm.edu.my')).toBe(
        '2024123456',
      )
      expect(extractStudentId('  2024000005@STUDENT.UITM.EDU.MY ')).toBe(
        '2024000005',
      )
      expect(extractStudentId('202412345@student.uitm.edu.my')).toBeNull()
      expect(extractStudentId('alice@student.uitm.edu.my')).toBeNull()
      expect(extractStudentId('no-at-sign')).toBeNull()
    })

    it('validates official 10-digit UiTM student emails only', () => {
      expect(isUitmStudentEmail('2024123456@student.uitm.edu.my')).toBe(true)
      expect(isUitmStudentEmail('2024123456@siswa.uitm.edu.my')).toBe(true)
      expect(isUitmStudentEmail('2024123456@gmail.com')).toBe(false)
      expect(isUitmStudentEmail('12345@student.uitm.edu.my')).toBe(false)
      expect(isUitmStudentEmail('student@uitm.edu.my')).toBe(false)
    })
  })

  describe('formatRm & getTagFallbackImage', () => {
    it('formats whole and decimal RM amounts and handles invalid inputs', () => {
      expect(formatRm(35)).toBe('RM 35')
      expect(formatRm('40.00')).toBe('RM 40')
      expect(formatRm(12.5)).toBe('RM 12.50')
      expect(formatRm('19.99')).toBe('RM 19.99')
      expect(formatRm('abc')).toBe('RM 0')
    })

    it('returns deterministic fallback images by category/tag and gigId', () => {
      expect(getTagFallbackImage('Programming', 0)).toBe(
        '/images/cat_programming.jpg',
      )
      expect(getTagFallbackImage('Creative', 0)).toBe('/images/cat_design.jpg')
      expect(getTagFallbackImage('Video Editing', 0)).toBe(
        '/images/cat_video.jpg',
      )
      expect(getTagFallbackImage('Writing', 0)).toBe('/images/cat_writing.jpg')
      expect(getTagFallbackImage('Tutoring', 0)).toBe('/images/guide_time.jpg')
    })
  })

  describe('Malaysian phone & campus resolution helpers', () => {
    it('formats 011 (11-digit) and 01x (10-digit) Malaysian mobile numbers', () => {
      expect(formatMalaysiaPhone('')).toBe('')
      expect(formatMalaysiaPhone('012')).toBe('012')
      expect(formatMalaysiaPhone('012345')).toBe('012-345')
      expect(formatMalaysiaPhone('0123456789')).toBe('012-345 6789')
      expect(formatMalaysiaPhone('01112345678')).toBe('011-1234 5678')
      expect(formatMalaysiaPhone('01112345678999')).toBe('011-1234 5678')
    })

    it('validates formatted Malaysian mobile numbers', () => {
      expect(isValidMalaysiaPhone('012-345 6789')).toBe(true)
      expect(isValidMalaysiaPhone('011-1234 5678')).toBe(true)
      expect(isValidMalaysiaPhone('011-123 4567')).toBe(false)
      expect(isValidMalaysiaPhone('0123456789')).toBe(false)
      expect(isValidMalaysiaPhone('020-123 4567')).toBe(false)
    })

    it('resolves canonical campus values from full, short, or legacy aliases', () => {
      expect(resolveCampusValue('UiTM Kampus Puncak Alam')).toBe(
        'UiTM Kampus Puncak Alam',
      )
      expect(resolveCampusValue('Shah Alam')).toBe('UiTM Shah Alam')
      expect(resolveCampusValue('UiTM Kampus Shah Alam')).toBe(
        'UiTM Shah Alam',
      )
      expect(resolveCampusValue('Kuala Terengganu')).toBe(
        'UiTM Kampus Kuala Terengganu Cendering',
      )
      expect(resolveCampusValue('Unknown Campus')).toBe('')
      expect(resolveCampusValue(null)).toBe('')
    })
  })
})
