import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import * as schema from '../db/schema'
import {
  createCookieJar,
  createInMemoryTestDb,
  mockCreateServerFn,
} from '../test/testServerEnv'
import type { AuthUser } from './auth'

const cookieJar = createCookieJar()
let testDbHandle: Awaited<ReturnType<typeof createInMemoryTestDb>>
let mockCurrentUser: AuthUser | null = null

vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => mockCreateServerFn(),
}))

vi.mock('@tanstack/react-start/server', () => ({
  getCookie: (name: string) => cookieJar.getCookie(name),
  setCookie: (name: string, value: string) => cookieJar.setCookie(name, value),
  deleteCookie: (name: string) => cookieJar.deleteCookie(name),
  getRequestIP: () => undefined,
}))

vi.mock('../db', () => ({
  getDb: async () => testDbHandle.db,
  schema,
}))

vi.mock('./auth', () => ({
  getCurrentUser: async () => mockCurrentUser,
}))

import {
  createOrderForGig,
  getFeaturedGigs,
  getGigById,
  listGigs,
  listRecentReviews,
  listTags,
} from './marketplace'

describe('server/marketplace', () => {
  let sellerId: number
  let buyerId: number
  let activeGigId: number
  let pausedGigId: number

  beforeAll(async () => {
    testDbHandle = await createInMemoryTestDb({ seed: false })
    const db = testDbHandle.db

    const [seller] = await db
      .insert(schema.users)
      .values({
        studentId: '2024100001',
        name: 'Farah Designer',
        email: '2024100001@student.uitm.edu.my',
        password: 'hashed-password',
        campus: 'UiTM Kampus Shah Alam',
        role: 'student',
        isVerified: true,
      })
      .returning()

    const [buyer] = await db
      .insert(schema.users)
      .values({
        studentId: '2024100002',
        name: 'Amir Buyer',
        email: '2024100002@student.uitm.edu.my',
        password: 'hashed-password',
        campus: 'UiTM Kampus Mukah',
        role: 'student',
        isVerified: true,
      })
      .returning()

    sellerId = seller.userId
    buyerId = buyer.userId

    const [designTag] = await db
      .insert(schema.tags)
      .values({ name: 'Design' })
      .returning()

    const [activeGig] = await db
      .insert(schema.gigs)
      .values({
        sellerId,
        title: 'Minimalist FYP Poster & Slide Deck',
        description:
          'Clean academic poster layout and 15-slide presentation deck with 2 revisions.',
        price: '45.00',
        category: 'Creative',
        status: 'active',
      })
      .returning()

    const [pausedGig] = await db
      .insert(schema.gigs)
      .values({
        sellerId,
        title: 'Paused Exam Week Tutoring',
        description: 'Currently paused for final exams across UiTM.',
        price: '30.00',
        category: 'Education',
        status: 'inactive',
      })
      .returning()

    activeGigId = activeGig.gigId
    pausedGigId = pausedGig.gigId

    await db.insert(schema.gigTags).values({
      gigId: activeGigId,
      tagId: designTag.tagId,
    })
  })

  afterAll(async () => {
    await testDbHandle.close()
  })

  beforeEach(() => {
    mockCurrentUser = null
  })

  it('lists active gigs, supports search and tag filters, and excludes paused gigs', async () => {
    const all = await listGigs({ data: {} })
    expect(all.total).toBe(1)
    expect(all.items[0]?.gigId).toBe(activeGigId)
    expect(all.items[0]?.tags).toEqual(['Design'])

    const matched = await listGigs({ data: { search: 'FYP Poster', tag: 'Design' } })
    expect(matched.total).toBe(1)

    const missed = await listGigs({ data: { search: 'Nonexistent Skill' } })
    expect(missed.total).toBe(0)
  })

  it('falls back to all campuses when a signed-in student has no local listings', async () => {
    mockCurrentUser = {
      userId: buyerId,
      studentId: '2024100002',
      name: 'Amir Buyer',
      email: '2024100002@student.uitm.edu.my',
      campus: 'UiTM Kampus Mukah',
      role: 'student',
      isVerified: true,
      profilePicture: null,
      bio: null,
    }

    const res = await listGigs({ data: {} })
    expect(res.didFallbackToAll).toBe(true)
    expect(res.effectiveCampusScope).toBe('all')
    expect(res.items).toHaveLength(1)

    // Explicit local filter respects local scope without fallback
    const explicitLocal = await listGigs({ data: { campus: 'local' } })
    expect(explicitLocal.effectiveCampusScope).toBe('local')
    expect(explicitLocal.items).toHaveLength(0)
  })

  it('returns featured gigs, tags, gig details, and recent reviews', async () => {
    const featured = await getFeaturedGigs()
    expect(featured).toHaveLength(1)

    const tagList = await listTags()
    expect(tagList[0]?.name).toBe('Design')
    expect(tagList[0]?.gigCount).toBe(1)

    const detail = await getGigById({ data: { gigId: activeGigId } })
    expect(detail?.title).toBe('Minimalist FYP Poster & Slide Deck')
    expect(await getGigById({ data: { gigId: 999999 } })).toBeNull()

    const reviews = await listRecentReviews()
    expect(Array.isArray(reviews)).toBe(true)
  })

  it('enforces self-order, inactive-gig, and duplicate-order guards in createOrderForGig', async () => {
    // Unauthenticated
    const unauth = await createOrderForGig({ data: { gigId: activeGigId } })
    expect(unauth.ok).toBe(false)

    // Self-order blocked
    mockCurrentUser = {
      userId: sellerId,
      studentId: '2024100001',
      name: 'Farah Designer',
      email: '2024100001@student.uitm.edu.my',
      campus: 'UiTM Kampus Shah Alam',
      role: 'student',
      isVerified: true,
      profilePicture: null,
      bio: null,
    }
    const selfOrder = await createOrderForGig({ data: { gigId: activeGigId } })
    expect(selfOrder.ok).toBe(false)

    // Switch to buyer
    mockCurrentUser = {
      userId: buyerId,
      studentId: '2024100002',
      name: 'Amir Buyer',
      email: '2024100002@student.uitm.edu.my',
      campus: 'UiTM Kampus Mukah',
      role: 'student',
      isVerified: true,
      profilePicture: null,
      bio: null,
    }

    // Paused gig blocked
    const pausedRes = await createOrderForGig({ data: { gigId: pausedGigId } })
    expect(pausedRes.ok).toBe(false)

    // Valid order succeeds
    const created = await createOrderForGig({ data: { gigId: activeGigId } })
    expect(created.ok).toBe(true)

    // Duplicate active order blocked
    const duplicate = await createOrderForGig({ data: { gigId: activeGigId } })
    expect(duplicate.ok).toBe(false)
  })

  it('sorts gigs by price_asc, price_desc, best_selling, and highest_rated', async () => {
    const db = testDbHandle.db

    const [budgetGig] = await db
      .insert(schema.gigs)
      .values({
        sellerId,
        title: 'Quick Proofreading Pass',
        description: 'Fast grammar check for short assignments.',
        price: '15.00',
        category: 'Writing',
        status: 'active',
      })
      .returning()

    const [premiumGig] = await db
      .insert(schema.gigs)
      .values({
        sellerId,
        title: 'Full Web App Prototype',
        description: 'End-to-end React + Postgres student prototype.',
        price: '120.00',
        category: 'Tech',
        status: 'active',
      })
      .returning()

    const [ord1, ord2] = await db
      .insert(schema.orders)
      .values([
        { buyerId, gigId: budgetGig.gigId, status: 'complete' },
        { buyerId, gigId: budgetGig.gigId, status: 'complete' },
      ])
      .returning()

    const [ord3] = await db
      .insert(schema.orders)
      .values({ buyerId, gigId: premiumGig.gigId, status: 'complete' })
      .returning()

    await db.insert(schema.reviews).values([
      {
        orderId: ord1.orderId,
        gigId: budgetGig.gigId,
        buyerId,
        sellerId,
        rating: 4,
        reviewText: 'Good and quick.',
      },
      {
        orderId: ord2.orderId,
        gigId: budgetGig.gigId,
        buyerId,
        sellerId,
        rating: 4,
        reviewText: 'Consistent quality.',
      },
      {
        orderId: ord3.orderId,
        gigId: premiumGig.gigId,
        buyerId,
        sellerId,
        rating: 5,
        reviewText: 'Outstanding work!',
      },
    ])

    const lowToHigh = await listGigs({ data: { sort: 'price_asc' } })
    expect(lowToHigh.items.map((g) => g.price)).toEqual([15, 45, 120])

    const highToLow = await listGigs({ data: { sort: 'price_desc' } })
    expect(highToLow.items.map((g) => g.price)).toEqual([120, 45, 15])

    const bestSelling = await listGigs({ data: { sort: 'best_selling' } })
    expect(bestSelling.items[0]?.gigId).toBe(budgetGig.gigId)
    expect(bestSelling.items[0]?.completedOrderCount).toBe(2)

    const highestRated = await listGigs({ data: { sort: 'highest_rated' } })
    expect(highestRated.items[0]?.gigId).toBe(premiumGig.gigId)
    expect(highestRated.items[0]?.avgRating).toBe(5)
  })

  it('hides gigs belonging to banned sellers in getGigById', async () => {
    const [bannedSeller] = await testDbHandle.db
      .insert(schema.users)
      .values({
        studentId: '2024100099',
        name: 'Suspended Seller',
        email: '2024100099@student.uitm.edu.my',
        password: 'hash',
        campus: 'UiTM Shah Alam',
        role: 'banned',
        isVerified: true,
      })
      .returning()

    const [bannedGig] = await testDbHandle.db
      .insert(schema.gigs)
      .values({
        sellerId: bannedSeller.userId,
        title: 'Hidden Suspended Listing',
        description: 'Should not be readable directly via getGigById.',
        price: '50.00',
        category: 'Tech',
        status: 'active',
      })
      .returning()

    expect(await getGigById({ data: { gigId: bannedGig.gigId } })).toBeNull()
  })
})
