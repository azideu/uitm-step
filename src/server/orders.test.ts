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
  completeSimulatedCheckout,
  getOrderForCheckout,
  submitOrderReview,
  transitionOrderStatus,
} from './orders'

describe('server/orders', () => {
  let buyer: AuthUser
  let seller: AuthUser
  let gigId: number
  let orderId: number
  let cancelOrderId: number

  beforeAll(async () => {
    testDbHandle = await createInMemoryTestDb({ seed: false })
    const db = testDbHandle.db

    const [uBuyer, uSeller] = await db
      .insert(schema.users)
      .values([
        {
          studentId: '2024300001',
          name: 'Haziq Buyer',
          email: '2024300001@student.uitm.edu.my',
          password: 'hash',
          campus: 'UiTM Kampus Shah Alam',
          role: 'student',
          isVerified: true,
        },
        {
          studentId: '2024300002',
          name: 'Syafiq Seller',
          email: '2024300002@student.uitm.edu.my',
          password: 'hash',
          campus: 'UiTM Kampus Puncak Alam',
          role: 'student',
          isVerified: true,
        },
      ])
      .returning()

    buyer = {
      userId: uBuyer.userId,
      studentId: uBuyer.studentId,
      name: uBuyer.name,
      email: uBuyer.email,
      campus: uBuyer.campus,
      role: 'student',
      isVerified: true,
      profilePicture: null,
      bio: null,
    }
    seller = {
      userId: uSeller.userId,
      studentId: uSeller.studentId,
      name: uSeller.name,
      email: uSeller.email,
      campus: uSeller.campus,
      role: 'student',
      isVerified: true,
      profilePicture: null,
      bio: null,
    }

    const [gig] = await db
      .insert(schema.gigs)
      .values({
        sellerId: seller.userId,
        title: 'Assignment Proofreading & Formatting',
        description: 'Full APA 7 formatting and grammar check in 24 hours.',
        price: '25.00',
        category: 'Writing',
        status: 'active',
      })
      .returning()
    gigId = gig.gigId

    const [o1, o2] = await db
      .insert(schema.orders)
      .values([
        { gigId, buyerId: buyer.userId, unitPrice: '25.00', status: 'pending' },
        { gigId, buyerId: buyer.userId, unitPrice: '25.00', status: 'pending' },
      ])
      .returning()
    orderId = o1.orderId
    cancelOrderId = o2.orderId
  })

  afterAll(async () => {
    await testDbHandle.close()
  })

  it('runs the full pending -> paid -> delivered -> complete -> review lifecycle', async () => {
    // Seller cannot open buyer checkout
    mockCurrentUser = seller
    const forbidden = await getOrderForCheckout({ data: { orderId } })
    expect(forbidden.status).toBe('forbidden')

    // Buyer can load checkout and settle via FPX
    mockCurrentUser = buyer
    const checkout = await getOrderForCheckout({ data: { orderId } })
    expect(checkout.status).toBe('ok')

    const paid = await completeSimulatedCheckout({
      data: {
        orderId,
        paymentMethod: 'fpx',
        fpxBank: 'Maybank2u',
      },
    })
    expect(paid.ok).toBe(true)
    if (paid.ok) {
      expect(paid.referenceNumber).toMatch(/^STEP-TXN-/)
      expect(paid.amount).toBe(25)
    }

    // Buyer cannot mark delivered (seller only)
    const buyerDeliver = await transitionOrderStatus({
      data: { orderId, action: 'deliver' },
    })
    expect(buyerDeliver.ok).toBe(false)

    // Seller marks delivered
    mockCurrentUser = seller
    const delivered = await transitionOrderStatus({
      data: { orderId, action: 'deliver' },
    })
    expect(delivered.ok).toBe(true)

    // Review before completion is rejected
    mockCurrentUser = buyer
    const earlyReview = await submitOrderReview({
      data: {
        orderId,
        rating: 5,
        reviewText: 'Great work but order is not completed yet.',
      },
    })
    expect(earlyReview.ok).toBe(false)

    // Buyer confirms complete
    const completed = await transitionOrderStatus({
      data: { orderId, action: 'complete' },
    })
    expect(completed.ok).toBe(true)

    // Buyer submits review once, duplicate is rejected
    const review = await submitOrderReview({
      data: {
        orderId,
        rating: 5,
        reviewText: 'Super clear APA formatting and fast turnaround!',
      },
    })
    expect(review.ok).toBe(true)

    const dupReview = await submitOrderReview({
      data: {
        orderId,
        rating: 4,
        reviewText: 'Trying to submit a second review for same order.',
      },
    })
    expect(dupReview.ok).toBe(false)
  })

  it('allows buyer to cancel a pending order and blocks paying a cancelled order', async () => {
    mockCurrentUser = buyer
    const cancelled = await transitionOrderStatus({
      data: { orderId: cancelOrderId, action: 'cancel' },
    })
    expect(cancelled.ok).toBe(true)

    const payCancelled = await completeSimulatedCheckout({
      data: {
        orderId: cancelOrderId,
        paymentMethod: 'wallet',
        eWallet: "Touch 'n Go eWallet",
      },
    })
    expect(payCancelled.ok).toBe(false)
  })

  it('snapshots order unitPrice so seller price edits cannot alter pending orders', async () => {
    const [snapOrder] = await testDbHandle.db
      .insert(schema.orders)
      .values({
        gigId,
        buyerId: buyer.userId,
        unitPrice: '25.00',
        status: 'pending',
      })
      .returning()

    // Seller spikes gig price after order creation
    await testDbHandle.db
      .update(schema.gigs)
      .set({ price: '999.00' })
      .where(eq(schema.gigs.gigId, gigId))

    mockCurrentUser = buyer
    const checkout = await getOrderForCheckout({
      data: { orderId: snapOrder.orderId },
    })
    expect(checkout.status).toBe('ok')
    if (checkout.status === 'ok') {
      expect(checkout.order.price).toBe(25)
    }

    const paid = await completeSimulatedCheckout({
      data: {
        orderId: snapOrder.orderId,
        paymentMethod: 'fpx',
        fpxBank: 'Maybank2u',
      },
    })
    expect(paid.ok).toBe(true)
    if (paid.ok) {
      expect(paid.amount).toBe(25)
    }
  })
})
