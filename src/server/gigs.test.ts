import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import * as schema from '../db/schema'
import {
  createInMemoryTestDb,
  mockCreateServerFn,
} from '../test/testServerEnv'
import type { AuthUser } from './auth'

let testDbHandle: Awaited<ReturnType<typeof createInMemoryTestDb>>
let mockCurrentUser: AuthUser | null = null

vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => mockCreateServerFn(),
}))

vi.mock('../db', () => ({
  getDb: async () => testDbHandle.db,
  schema,
}))

vi.mock('./auth', () => ({
  getCurrentUser: async () => mockCurrentUser,
}))

import { createGig, getGigForEdit, toggleGigStatus, updateGig } from './gigs'

describe('server/gigs', () => {
  let owner: AuthUser
  let otherStudent: AuthUser
  let techTagId: number
  let writingTagId: number

  beforeAll(async () => {
    testDbHandle = await createInMemoryTestDb({ seed: false })
    const db = testDbHandle.db

    const [u1, u2] = await db
      .insert(schema.users)
      .values([
        {
          studentId: '2024200001',
          name: 'Zahin Dev',
          email: '2024200001@student.uitm.edu.my',
          password: 'hash',
          campus: 'UiTM Kampus Shah Alam',
          role: 'student',
          isVerified: true,
        },
        {
          studentId: '2024200002',
          name: 'Danish Peer',
          email: '2024200002@student.uitm.edu.my',
          password: 'hash',
          campus: 'UiTM Kampus Puncak Alam',
          role: 'student',
          isVerified: true,
        },
      ])
      .returning()

    owner = {
      userId: u1.userId,
      studentId: u1.studentId,
      name: u1.name,
      email: u1.email,
      campus: u1.campus,
      role: 'student',
      isVerified: true,
      profilePicture: null,
      bio: null,
    }
    otherStudent = {
      userId: u2.userId,
      studentId: u2.studentId,
      name: u2.name,
      email: u2.email,
      campus: u2.campus,
      role: 'student',
      isVerified: true,
      profilePicture: null,
      bio: null,
    }

    const [t1, t2] = await db
      .insert(schema.tags)
      .values([{ name: 'Programming' }, { name: 'Writing' }])
      .returning()
    techTagId = t1.tagId
    writingTagId = t2.tagId
  })

  afterAll(async () => {
    await testDbHandle.close()
  })

  beforeEach(() => {
    mockCurrentUser = owner
  })

  it('creates, reads for edit, updates, and toggles a student gig with ownership checks', async () => {
    const created = await createGig({
      data: {
        title: 'React & TypeScript Bug Fixing for FYP',
        category: 'Tech',
        price: 50,
        description:
          'Debug React components, routing, and API calls with a clear walkthrough.',
        imageUrl: null,
        youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
        tagIds: [techTagId, 99999],
      },
    })
    expect(created.ok).toBe(true)
    if (!created.ok) return

    // Owner can load gig for edit with valid tags only
    const editView = await getGigForEdit({ data: { gigId: created.gigId } })
    expect(editView.status).toBe('ok')
    if (editView.status === 'ok') {
      expect(editView.gig.tagIds).toEqual([techTagId])
      expect(editView.gig.price).toBe(50)
    }

    // Another student cannot edit or toggle
    mockCurrentUser = otherStudent
    const forbiddenEdit = await getGigForEdit({
      data: { gigId: created.gigId },
    })
    expect(forbiddenEdit.status).toBe('forbidden')

    const forbiddenUpdate = await updateGig({
      data: {
        gigId: created.gigId,
        title: 'Hijacked Title Attempt',
        category: 'Writing',
        price: 10,
        description: 'Attempting to overwrite another student listing.',
        imageUrl: null,
        youtubeUrl: null,
        tagIds: [],
      },
    })
    expect(forbiddenUpdate.ok).toBe(false)

    const forbiddenToggle = await toggleGigStatus({
      data: { gigId: created.gigId, status: 'inactive' },
    })
    expect(forbiddenToggle.ok).toBe(false)

    // Owner can update gig and tags
    mockCurrentUser = owner
    const updated = await updateGig({
      data: {
        gigId: created.gigId,
        title: 'Updated React + Drizzle FYP Support',
        category: 'Tech',
        price: 65,
        description:
          'Updated deliverables including Drizzle schema fixes and deployment tips.',
        imageUrl: null,
        youtubeUrl: null,
        tagIds: [writingTagId],
      },
    })
    expect(updated.ok).toBe(true)

    const reloaded = await getGigForEdit({ data: { gigId: created.gigId } })
    expect(reloaded.status).toBe('ok')
    if (reloaded.status === 'ok') {
      expect(reloaded.gig.title).toBe('Updated React + Drizzle FYP Support')
      expect(reloaded.gig.price).toBe(65)
      expect(reloaded.gig.tagIds).toEqual([writingTagId])
    }

    // Owner can pause & reactivate
    const paused = await toggleGigStatus({
      data: { gigId: created.gigId, status: 'inactive' },
    })
    expect(paused.ok).toBe(true)
    if (paused.ok) {
      expect(paused.status).toBe('inactive')
      expect(paused.activeOrderCount).toBe(0)
    }

    const reactivated = await toggleGigStatus({
      data: { gigId: created.gigId, status: 'active' },
    })
    expect(reactivated.ok).toBe(true)
    if (reactivated.ok) expect(reactivated.status).toBe('active')

    // Rejects arbitrary external HTTPS image URLs at runtime schema validation
    await expect(
      createGig({
        data: {
          title: 'External Tracker Image Gig',
          category: 'Tech',
          price: 30,
          description:
            'Attempting to save an arbitrary external HTTPS cover URL.',
          imageUrl: 'https://evil.example.com/tracker.png',
          youtubeUrl: null,
          tagIds: [],
        },
      }),
    ).rejects.toThrow(/uploaded cover image/i)
  })
})
