import { describe, expect, it } from 'vitest'
import {
  filterGuidesByTopic,
  getGuideBySlug,
  getOtherGuides,
  GUIDE_TOPICS,
  MARKETPLACE_DISCIPLINE_LINKS,
  STUDENT_GUIDES,
} from './guides'

describe('lib/guides', () => {
  it('contains all 3 expected student playbooks with unique section anchors', () => {
    expect(STUDENT_GUIDES.map((g) => g.slug)).toEqual([
      'portfolio',
      'pricing',
      'time',
    ])
    expect(GUIDE_TOPICS.map((t) => t.id)).toEqual([
      'career',
      'finance',
      'student-life',
    ])

    for (const guide of STUDENT_GUIDES) {
      expect(guide.sections.length).toBeGreaterThanOrEqual(4)
      const ids = guide.sections.map((s) => s.id)
      expect(new Set(ids).size).toBe(ids.length)
      for (const section of guide.sections) {
        expect(section.paragraphs.length).toBeGreaterThan(0)
      }
    }
  })

  it('resolves valid slugs and returns undefined for unknown slugs', () => {
    expect(getGuideBySlug('portfolio')?.topic).toBe('career')
    expect(getGuideBySlug('pricing')?.cover.kind).toBe('plate')
    expect(getGuideBySlug('time')?.topic).toBe('student-life')
    expect(getGuideBySlug('nonexistent')).toBeUndefined()
  })

  it('filters guides by topic and falls back to all guides for invalid topics', () => {
    expect(filterGuidesByTopic()).toHaveLength(3)
    expect(filterGuidesByTopic('all')).toHaveLength(3)
    expect(filterGuidesByTopic('unknown-topic')).toHaveLength(3)

    expect(filterGuidesByTopic('career').map((g) => g.slug)).toEqual([
      'portfolio',
    ])
    expect(filterGuidesByTopic('finance').map((g) => g.slug)).toEqual([
      'pricing',
    ])
    expect(filterGuidesByTopic('student-life').map((g) => g.slug)).toEqual([
      'time',
    ])
  })

  it('returns the other 2 guides for getOtherGuides', () => {
    expect(getOtherGuides('pricing').map((g) => g.slug)).toEqual([
      'portfolio',
      'time',
    ])
  })

  it('avoids redundant currency labels and unverified quotes', () => {
    const serialized = JSON.stringify(STUDENT_GUIDES)
    expect(serialized).not.toMatch(/MYR\s*\(RM\)/i)
    expect(serialized).not.toMatch(/\bin RM\b/i)
    expect(serialized).not.toMatch(/RM Rate Guide/i)
    expect(serialized).not.toMatch(/Ainun Nadiah/i)
    expect(MARKETPLACE_DISCIPLINE_LINKS.map((d) => d.tag)).toEqual([
      'Programming',
      'Design',
      'Writing',
      'Tutor',
    ])
  })
})
