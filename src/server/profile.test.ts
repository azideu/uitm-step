import bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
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

import {
  changeMyPassword,
  getPublicProfile,
  listMySubmittedReports,
  updateMyProfile,
} from './profile'

describe('server/profile', () => {
  let seller: AuthUser
  let buyer: AuthUser
  let bannedUserId: number

  beforeAll(async () => {
    testDbHandle = await createInMemoryTestDb({ seed: false })
    const db = testDbHandle.db

    const sellerHash = await bcrypt.hash('OldPass123!', 4)
    const buyerHash = await bcrypt.hash('BuyerPass123!', 4)

    const [uSeller, uBuyer, uBanned] = await db
      .insert(schema.users)
      .values([
        {
          studentId: '2024600001',
          name: 'Nadia Designer',
          email: '2024600001@student.uitm.edu.my',
          password: sellerHash,
          campus: 'UiTM Shah Alam',
          role: 'student',
          bio: 'Graphic design & presentation slides.',
          isVerified: true,
        },
        {
          studentId: '2024600002',
          name: 'Hafiz Buyer',
          email: '2024600002@student.uitm.edu.my',
          password: buyerHash,
          campus: 'UiTM Kampus Puncak Alam',
          role: 'student',
          isVerified: true,
        },
        {
          studentId: '2024600003',
          name: 'Banned Student',
          email: '2024600003@student.uitm.edu.my',
          password: buyerHash,
          campus: 'UiTM Shah Alam',
          role: 'banned',
          isVerified: true,
        },
      ])
      .returning()

    seller = {
      userId: uSeller.userId,
      studentId: uSeller.studentId,
      name: uSeller.name,
      email: uSeller.email,
      campus: uSeller.campus,
      role: uSeller.role,
      isVerified: uSeller.isVerified,
      profilePicture: uSeller.profilePicture,
      bio: uSeller.bio,
    }
    buyer = {
      userId: uBuyer.userId,
      studentId: uBuyer.studentId,
      name: uBuyer.name,
      email: uBuyer.email,
      campus: uBuyer.campus,
      role: uBuyer.role,
      isVerified: uBuyer.isVerified,
      profilePicture: uBuyer.profilePicture,
      bio: uBuyer.bio,
    }
    bannedUserId = uBanned.userId

    const [activeGig, inactiveGig] = await db
      .insert(schema.gigs)
      .values([
        {
          sellerId: seller.userId,
          title: 'FYP Slide Deck Redesign',
          description: 'Clean slides for thesis defense.',
          price: '45.00',
          category: 'Creative',
          status: 'active',
        },
        {
          sellerId: seller.userId,
          title: 'Paused Flyer',
          description: 'Not currently offered.',
          price: '20.00',
          category: 'Creative',
          status: 'inactive',
        },
      ])
      .returning()

    const [completedOrder] = await db
      .insert(schema.orders)
      .values({
        buyerId: buyer.userId,
        gigId: activeGig.gigId,
        status: 'complete',
      })
      .returning()

    await db.insert(schema.reviews).values({
      orderId: completedOrder.orderId,
      gigId: activeGig.gigId,
      buyerId: buyer.userId,
      sellerId: seller.userId,
      rating: 5,
      reviewText: 'Delivered ahead of my presentation!',
    })

    // Seed an unrelated inactive gig order to ensure completed count only counts complete
    await db.insert(schema.orders).values({
      buyerId: buyer.userId,
      gigId: inactiveGig.gigId,
      status: 'pending',
    })

    // Seed two reports: one by buyer, one by seller
    await db.insert(schema.reports).values([
      {
        reporterId: buyer.userId,
        reportedId: seller.userId,
        reason: 'non_delivery',
        details: 'Late delivery on draft milestone.',
        status: 'pending',
      },
      {
        reporterId: seller.userId,
        reportedId: buyer.userId,
        reason: 'other',
        details: 'Unrelated report by seller.',
        status: 'reviewed',
        adminNote: 'Resolved with warning.',
      },
    ])
  })

  afterAll(async () => {
    await testDbHandle.close()
  })

  it('returns public profile with active gigs, reviews, and stats while hiding banned users', async () => {
    const res = await getPublicProfile({ data: { userId: seller.userId } })
    expect(res.status).toBe('ok')
    if (res.status !== 'ok') return

    expect(res.profile.user.name).toBe('Nadia Designer')
    expect(res.profile.gigs).toHaveLength(1)
    expect(res.profile.gigs[0].title).toBe('FYP Slide Deck Redesign')
    expect(res.profile.gigs[0].completedOrderCount).toBe(1)
    expect(res.profile.reviews).toHaveLength(1)
    expect(res.profile.stats.overallRating).toBe(5)
    expect(res.profile.stats.reviewCount).toBe(1)
    expect(res.profile.stats.activeGigCount).toBe(1)
    expect(res.profile.stats.completedSalesCount).toBe(1)

    const bannedRes = await getPublicProfile({ data: { userId: bannedUserId } })
    expect(bannedRes.status).toBe('not_found')

    const missingRes = await getPublicProfile({ data: { userId: 999999 } })
    expect(missingRes.status).toBe('not_found')
  })

  it('updates own profile fields and rejects invalid campuses or avatar paths', async () => {
    mockCurrentUser = seller

    const badCampus = await updateMyProfile({
      data: {
        name: 'Nadia Designer',
        bio: 'Updated bio',
        campus: 'Not A Real Campus',
      },
    })
    expect(badCampus.ok).toBe(false)

    const badAvatar = await updateMyProfile({
      data: {
        name: 'Nadia Designer',
        bio: 'Updated bio',
        campus: 'UiTM Shah Alam',
        profilePicture: 'https://evil.example/avatar.png',
      },
    })
    expect(badAvatar.ok).toBe(false)

    const okRes = await updateMyProfile({
      data: {
        name: 'Nadia A.',
        bio: 'CS & Design student at Shah Alam.',
        campus: 'UiTM Kampus Puncak Alam',
        profilePicture: '/uploads/avatars/avatar_test-123.png',
      },
    })
    expect(okRes.ok).toBe(true)
    if (!okRes.ok) return
    expect(okRes.user.name).toBe('Nadia A.')
    expect(okRes.user.campus).toBe('UiTM Kampus Puncak Alam')
    expect(okRes.user.profilePicture).toBe('/uploads/avatars/avatar_test-123.png')
    mockCurrentUser = okRes.user
  })

  it('validates current password and updates hash on changeMyPassword', async () => {
    mockCurrentUser = seller

    const wrongCurrent = await changeMyPassword({
      data: {
        currentPassword: 'WrongPassword!',
        newPassword: 'NewPassword123!',
      },
    })
    expect(wrongCurrent.ok).toBe(false)

    const samePassword = await changeMyPassword({
      data: {
        currentPassword: 'OldPass123!',
        newPassword: 'OldPass123!',
      },
    })
    expect(samePassword.ok).toBe(false)

    const okRes = await changeMyPassword({
      data: {
        currentPassword: 'OldPass123!',
        newPassword: 'NewPassword123!',
      },
    })
    expect(okRes.ok).toBe(true)

    const [row] = await testDbHandle.db
      .select({ password: schema.users.password })
      .from(schema.users)
      .where(eq(schema.users.userId, seller.userId))
      .limit(1)

    expect(await bcrypt.compare('NewPassword123!', row.password)).toBe(true)
  })

  it('lists only reports submitted by the signed-in student', async () => {
    mockCurrentUser = buyer
    const buyerReports = await listMySubmittedReports()
    expect(buyerReports.ok).toBe(true)
    expect(buyerReports.reports).toHaveLength(1)
    expect(buyerReports.reports[0].reportedId).toBe(seller.userId)
    expect(buyerReports.reports[0].status).toBe('pending')

    mockCurrentUser = seller
    const sellerReports = await listMySubmittedReports()
    expect(sellerReports.ok).toBe(true)
    expect(sellerReports.reports).toHaveLength(1)
    expect(sellerReports.reports[0].reportedId).toBe(buyer.userId)
    expect(sellerReports.reports[0].adminNote).toBe('Resolved with warning.')
  })
})
