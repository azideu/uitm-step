import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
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

import { getDashboardData } from './dashboard'

describe('server/dashboard', () => {
  let studentA: AuthUser
  let studentB: AuthUser

  beforeAll(async () => {
    testDbHandle = await createInMemoryTestDb({ seed: false })
    const db = testDbHandle.db

    const [uA, uB] = await db
      .insert(schema.users)
      .values([
        {
          studentId: '2024400001',
          name: 'Student A',
          email: '2024400001@student.uitm.edu.my',
          password: 'hash',
          campus: 'UiTM Kampus Shah Alam',
          role: 'student',
          isVerified: true,
        },
        {
          studentId: '2024400002',
          name: 'Student B',
          email: '2024400002@student.uitm.edu.my',
          password: 'hash',
          campus: 'UiTM Kampus Melaka',
          role: 'student',
          isVerified: true,
        },
      ])
      .returning()

    studentA = {
      userId: uA.userId,
      studentId: uA.studentId,
      name: uA.name,
      email: uA.email,
      campus: uA.campus,
      role: 'student',
      isVerified: true,
      profilePicture: null,
      bio: null,
    }
    studentB = {
      userId: uB.userId,
      studentId: uB.studentId,
      name: uB.name,
      email: uB.email,
      campus: uB.campus,
      role: 'student',
      isVerified: true,
      profilePicture: null,
      bio: null,
    }

    const [gigA] = await db
      .insert(schema.gigs)
      .values({
        sellerId: studentA.userId,
        title: 'Python Data Cleaning Script',
        description: 'Clean CSV/Excel datasets with pandas and summary charts.',
        price: '40.00',
        category: 'Tech',
        status: 'active',
      })
      .returning()

    const [gigB] = await db
      .insert(schema.gigs)
      .values({
        sellerId: studentB.userId,
        title: 'Canva Pitch Deck Design',
        description: '10-slide presentation deck with brand palette.',
        price: '30.00',
        category: 'Creative',
        status: 'active',
      })
      .returning()

    await db.insert(schema.orders).values([
      // Student B hired Student A (paid -> selling order to fulfill for A)
      { gigId: gigA.gigId, buyerId: studentB.userId, status: 'paid' },
      // Student B hired Student A (complete -> earned RM 40 for A)
      { gigId: gigA.gigId, buyerId: studentB.userId, status: 'complete' },
      // Student A hired Student B (complete -> spent RM 30 for A)
      { gigId: gigB.gigId, buyerId: studentA.userId, status: 'complete' },
    ])
  })

  afterAll(async () => {
    await testDbHandle.close()
  })

  it('returns unauthenticated when no user is signed in', async () => {
    mockCurrentUser = null
    const res = await getDashboardData()
    expect(res.authenticated).toBe(false)
  })

  it('denies dashboard data access to banned or unverified accounts', async () => {
    mockCurrentUser = { ...studentA, role: 'banned' }
    expect((await getDashboardData()).authenticated).toBe(false)

    mockCurrentUser = { ...studentA, isVerified: false }
    expect((await getDashboardData()).authenticated).toBe(false)
  })

  it('computes accurate buying/selling KPIs, orders, and seller gig summaries', async () => {
    mockCurrentUser = studentA
    const res = await getDashboardData()
    expect(res.authenticated).toBe(true)
    if (!res.authenticated) return

    expect(res.buyingOrders).toHaveLength(1)
    expect(res.buyingStats.totalSpent).toBe(30)
    expect(res.buyingStats.completedOrders).toBe(1)
    expect(res.buyingStats.activeOrders).toBe(0)

    expect(res.sellingOrders).toHaveLength(2)
    expect(res.sellingStats.totalEarned).toBe(40)
    expect(res.sellingStats.pendingClearance).toBe(40)
    expect(res.sellingStats.ordersToFulfill).toBe(1)
    expect(res.sellingStats.activeListings).toBe(1)

    expect(res.sellerAnalytics.clearedEarnings).toBe(40)
    expect(res.sellerAnalytics.pendingClearance).toBe(40)
    expect(res.sellerAnalytics.monthlyEarnings).toHaveLength(6)
    const currentMonthBucket = res.sellerAnalytics.monthlyEarnings[5]
    expect(currentMonthBucket?.amount).toBe(80)
    expect(currentMonthBucket?.orderCount).toBe(2)

    expect(res.sellerAnalytics.gigPerformance).toHaveLength(1)
    expect(res.sellerAnalytics.gigPerformance[0]?.title).toBe(
      'Python Data Cleaning Script',
    )
    expect(res.sellerAnalytics.gigPerformance[0]?.revenue).toBe(80)
    expect(res.sellerAnalytics.gigPerformance[0]?.orderCount).toBe(2)

    expect(res.myGigs).toHaveLength(1)
    expect(res.myGigs[0]?.activeOrderCount).toBe(1)
  })
})
