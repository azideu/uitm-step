import crypto from 'node:crypto'
import { createServerFn } from '@tanstack/react-start'
import { and, desc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { getDb, schema } from '../db'
import { getCampusCode, shortCampusName } from '../lib/uitm'
import { getCurrentUser } from './auth'
import { requireVerifiedStudent } from './guard'
import { createNotification } from './notify'
import { checkRateLimit } from './rateLimit'

export interface CheckoutTransactionInfo {
  referenceNumber: string
  bankName: string
  amount: number
  status: 'success' | 'failed' | 'pending'
  createdAt: string
}

export interface CheckoutOrderView {
  orderId: number
  gigId: number
  gigTitle: string
  gigCategory: string
  gigImageUrl: string | null
  price: number
  orderStatus: 'pending' | 'paid' | 'delivered' | 'complete' | 'cancelled'
  createdAt: string
  sellerName: string
  sellerCampusShort: string
  sellerCampusCode: string
  buyerEmail: string
  buyerName: string
  buyerStudentId: string
  buyerCampusShort: string
  transaction: CheckoutTransactionInfo | null
}

export type GetOrderForCheckoutResult =
  | { status: 'unauthenticated' }
  | { status: 'forbidden'; error: string }
  | { status: 'ok'; order: CheckoutOrderView }

export const getOrderForCheckout = createServerFn({ method: 'GET' })
  .validator(z.object({ orderId: z.number().int().positive() }))
  .handler(async ({ data }): Promise<GetOrderForCheckoutResult> => {
    const user = await getCurrentUser()
    if (!user) {
      return { status: 'unauthenticated' as const }
    }
    if (user.role === 'banned') {
      return {
        status: 'forbidden' as const,
        error: 'Your account has been suspended.',
      }
    }

    const db = await getDb()
    const rows = await db
      .select({
        orderId: schema.orders.orderId,
        buyerId: schema.orders.buyerId,
        orderStatus: schema.orders.status,
        createdAt: schema.orders.createdAt,
        gigId: schema.gigs.gigId,
        gigTitle: schema.gigs.title,
        gigCategory: schema.gigs.category,
        gigImageUrl: schema.gigs.imageUrl,
        unitPrice: schema.orders.unitPrice,
        gigPrice: schema.gigs.price,
        sellerName: schema.users.name,
        sellerCampus: schema.users.campus,
      })
      .from(schema.orders)
      .innerJoin(schema.gigs, eq(schema.orders.gigId, schema.gigs.gigId))
      .innerJoin(schema.users, eq(schema.gigs.sellerId, schema.users.userId))
      .where(eq(schema.orders.orderId, data.orderId))
      .limit(1)

    const row = rows[0]
    if (!row || row.buyerId !== user.userId) {
      return {
        status: 'forbidden' as const,
        error: 'Order not found or you do not have access to this checkout.',
      }
    }

    const txnRows = await db
      .select({
        referenceNumber: schema.transactions.referenceNumber,
        bankName: schema.transactions.bankName,
        amount: schema.transactions.amount,
        status: schema.transactions.status,
        createdAt: schema.transactions.createdAt,
      })
      .from(schema.transactions)
      .where(eq(schema.transactions.orderId, row.orderId))
      .orderBy(desc(schema.transactions.createdAt))
      .limit(1)

    const latestTxn = txnRows[0]

    const order: CheckoutOrderView = {
      orderId: row.orderId,
      gigId: row.gigId,
      gigTitle: row.gigTitle,
      gigCategory: row.gigCategory,
      gigImageUrl: row.gigImageUrl,
      price: Number.parseFloat(row.unitPrice ?? row.gigPrice),
      orderStatus: row.orderStatus,
      createdAt: row.createdAt.toISOString(),
      sellerName: row.sellerName,
      sellerCampusShort: shortCampusName(row.sellerCampus),
      sellerCampusCode: getCampusCode(row.sellerCampus),
      buyerEmail: user.email,
      buyerName: user.name,
      buyerStudentId: user.studentId,
      buyerCampusShort: shortCampusName(user.campus),
      transaction: latestTxn
        ? {
            referenceNumber: latestTxn.referenceNumber,
            bankName: latestTxn.bankName,
            amount: Number.parseFloat(latestTxn.amount),
            status: latestTxn.status,
            createdAt: latestTxn.createdAt.toISOString(),
          }
        : null,
    }

    return {
      status: 'ok' as const,
      order,
    }
  })

export const completeSimulatedCheckout = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      orderId: z.number().int().positive(),
      paymentMethod: z.enum(['fpx', 'card', 'wallet']),
      fpxBank: z.string().trim().max(80).optional(),
      eWallet: z.string().trim().max(80).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const auth = await requireVerifiedStudent()
    if (!auth.ok) {
      return { ok: false as const, error: auth.error }
    }
    const { user } = auth

    const rate = checkRateLimit(`checkout:${user.userId}`, {
      limit: 20,
      windowMs: 600_000,
    })
    if (!rate.allowed) {
      return {
        ok: false as const,
        error: `Too many checkout attempts. Try again in ${rate.retryAfterSec}s.`,
      }
    }

    const db = await getDb()
    const rows = await db
      .select({
        orderId: schema.orders.orderId,
        buyerId: schema.orders.buyerId,
        status: schema.orders.status,
        unitPrice: schema.orders.unitPrice,
        gigPrice: schema.gigs.price,
        gigTitle: schema.gigs.title,
        sellerId: schema.gigs.sellerId,
        sellerName: schema.users.name,
        sellerEmail: schema.users.email,
      })
      .from(schema.orders)
      .innerJoin(schema.gigs, eq(schema.orders.gigId, schema.gigs.gigId))
      .innerJoin(schema.users, eq(schema.gigs.sellerId, schema.users.userId))
      .where(eq(schema.orders.orderId, data.orderId))
      .limit(1)

    const order = rows[0]
    if (!order || order.buyerId !== user.userId) {
      return {
        ok: false as const,
        error: 'Order not found or access denied.',
      }
    }

    if (order.status !== 'pending') {
      return {
        ok: false as const,
        error: `This order is already ${order.status}.`,
      }
    }

    let bankName = 'Credit/Debit Card (Test)'
    if (data.paymentMethod === 'fpx') {
      bankName = `FPX: ${data.fpxBank || 'Maybank2u'}`
    } else if (data.paymentMethod === 'wallet') {
      bankName = `E-Wallet: ${data.eWallet || "Touch 'n Go eWallet"}`
    }

    const referenceNumber = `STEP-TXN-${crypto.randomBytes(4).toString('hex').toUpperCase()}${crypto.randomInt(100, 999)}`

    const settled = await db.transaction(async (tx) => {
      const updated = await tx
        .update(schema.orders)
        .set({ status: 'paid' })
        .where(
          and(
            eq(schema.orders.orderId, data.orderId),
            eq(schema.orders.status, 'pending'),
          ),
        )
        .returning({ orderId: schema.orders.orderId })

      if (updated.length === 0) {
        return null
      }

      const effectivePrice = order.unitPrice ?? order.gigPrice
      const [insertedTxn] = await tx
        .insert(schema.transactions)
        .values({
          orderId: data.orderId,
          referenceNumber,
          bankName,
          amount: effectivePrice,
          status: 'success',
        })
        .returning({
          referenceNumber: schema.transactions.referenceNumber,
          bankName: schema.transactions.bankName,
          amount: schema.transactions.amount,
          createdAt: schema.transactions.createdAt,
        })

      return insertedTxn
    })

    if (!settled) {
      return {
        ok: false as const,
        error: 'Order is no longer pending and could not be settled.',
      }
    }

    const amountNumber = Number.parseFloat(settled.amount)
    await createNotification({
      userId: order.sellerId,
      type: 'order_paid',
      title: `Payment received for Order #${data.orderId}`,
      body: `${user.name} paid RM ${amountNumber.toFixed(2)} for "${order.gigTitle}" (${settled.referenceNumber}).`,
      href: '/dashboard?mode=selling',
      email: { to: order.sellerEmail, name: order.sellerName },
    })

    return {
      ok: true as const,
      referenceNumber: settled.referenceNumber,
      bankName: settled.bankName,
      amount: amountNumber,
      createdAt: settled.createdAt.toISOString(),
    }
  })

export const transitionOrderStatus = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      orderId: z.number().int().positive(),
      action: z.enum(['cancel', 'deliver', 'complete']),
    }),
  )
  .handler(async ({ data }) => {
    const auth = await requireVerifiedStudent()
    if (!auth.ok) {
      return { ok: false as const, error: auth.error }
    }
    const { user } = auth

    const db = await getDb()
    const rows = await db
      .select({
        orderId: schema.orders.orderId,
        buyerId: schema.orders.buyerId,
        sellerId: schema.gigs.sellerId,
        gigTitle: schema.gigs.title,
        status: schema.orders.status,
      })
      .from(schema.orders)
      .innerJoin(schema.gigs, eq(schema.orders.gigId, schema.gigs.gigId))
      .where(eq(schema.orders.orderId, data.orderId))
      .limit(1)

    const order = rows[0]
    if (!order) {
      return { ok: false as const, error: 'Order not found.' }
    }

    let expectedStatus: 'pending' | 'paid' | 'delivered'
    let nextStatus: 'cancelled' | 'delivered' | 'complete'

    if (data.action === 'cancel') {
      if (order.buyerId !== user.userId) {
        return {
          ok: false as const,
          error: 'Only the buyer can cancel a pending order.',
        }
      }
      if (order.status !== 'pending') {
        return {
          ok: false as const,
          error: 'Only pending orders can be cancelled before payment.',
        }
      }
      expectedStatus = 'pending'
      nextStatus = 'cancelled'
    } else if (data.action === 'deliver') {
      if (order.sellerId !== user.userId) {
        return {
          ok: false as const,
          error: 'Only the seller of this listing can mark it as delivered.',
        }
      }
      if (order.status !== 'paid') {
        return {
          ok: false as const,
          error: 'You can only deliver an order after payment is confirmed.',
        }
      }
      expectedStatus = 'paid'
      nextStatus = 'delivered'
    } else {
      if (order.buyerId !== user.userId) {
        return {
          ok: false as const,
          error: 'Only the buyer can confirm order completion.',
        }
      }
      if (order.status !== 'delivered') {
        return {
          ok: false as const,
          error: 'You can only complete an order once the seller marks it delivered.',
        }
      }
      expectedStatus = 'delivered'
      nextStatus = 'complete'
    }

    const updated = await db
      .update(schema.orders)
      .set({ status: nextStatus })
      .where(
        and(
          eq(schema.orders.orderId, order.orderId),
          eq(schema.orders.status, expectedStatus),
        ),
      )
      .returning({ orderId: schema.orders.orderId })

    if (updated.length === 0) {
      return {
        ok: false as const,
        error: 'Order state changed concurrently. Refresh and try again.',
      }
    }

    if (data.action === 'cancel') {
      await createNotification({
        userId: order.sellerId,
        type: 'order_cancelled',
        title: `Order #${order.orderId} cancelled`,
        body: `${user.name} cancelled the pending order for "${order.gigTitle}".`,
        href: '/dashboard?mode=selling',
      })
    } else if (data.action === 'deliver') {
      const [buyerRow] = await db
        .select({ name: schema.users.name, email: schema.users.email })
        .from(schema.users)
        .where(eq(schema.users.userId, order.buyerId))
        .limit(1)

      await createNotification({
        userId: order.buyerId,
        type: 'order_delivered',
        title: `Order #${order.orderId} marked delivered`,
        body: `${user.name} marked "${order.gigTitle}" as delivered. Review the handover and confirm completion.`,
        href: '/dashboard?mode=buying',
        email: buyerRow
          ? { to: buyerRow.email, name: buyerRow.name }
          : null,
      })
    } else {
      await createNotification({
        userId: order.sellerId,
        type: 'order_completed',
        title: `Order #${order.orderId} completed`,
        body: `${user.name} confirmed completion for "${order.gigTitle}".`,
        href: '/dashboard?mode=selling',
      })
    }

    return {
      ok: true as const,
      newStatus: nextStatus,
    }
  })

export const submitOrderReview = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      orderId: z.number().int().positive(),
      rating: z.number().int().min(1).max(5),
      reviewText: z
        .string()
        .trim()
        .min(10, 'Review must be at least 10 characters.')
        .max(1000, 'Review cannot exceed 1,000 characters.'),
    }),
  )
  .handler(async ({ data }) => {
    const auth = await requireVerifiedStudent()
    if (!auth.ok) {
      return { ok: false as const, error: auth.error }
    }
    const { user } = auth

    const db = await getDb()
    const rows = await db
      .select({
        orderId: schema.orders.orderId,
        gigId: schema.orders.gigId,
        gigTitle: schema.gigs.title,
        buyerId: schema.orders.buyerId,
        sellerId: schema.gigs.sellerId,
        status: schema.orders.status,
      })
      .from(schema.orders)
      .innerJoin(schema.gigs, eq(schema.orders.gigId, schema.gigs.gigId))
      .where(eq(schema.orders.orderId, data.orderId))
      .limit(1)

    const order = rows[0]
    if (!order || order.buyerId !== user.userId) {
      return {
        ok: false as const,
        error: 'You can only review your own completed orders.',
      }
    }

    if (order.status !== 'complete') {
      return {
        ok: false as const,
        error: 'Confirm order completion before submitting a review.',
      }
    }

    const existing = await db
      .select({ reviewId: schema.reviews.reviewId })
      .from(schema.reviews)
      .where(eq(schema.reviews.orderId, order.orderId))
      .limit(1)

    if (existing.length > 0) {
      return {
        ok: false as const,
        error: 'You have already submitted a review for this order.',
      }
    }

    await db.insert(schema.reviews).values({
      orderId: order.orderId,
      gigId: order.gigId,
      buyerId: user.userId,
      sellerId: order.sellerId,
      rating: data.rating,
      reviewText: data.reviewText,
    })

    await createNotification({
      userId: order.sellerId,
      type: 'review_received',
      title: `New ${data.rating}-star review`,
      body: `${user.name} reviewed "${order.gigTitle}".`,
      href: `/gigs/${order.gigId}`,
    })

    return {
      ok: true as const,
      gigId: order.gigId,
    }
  })
