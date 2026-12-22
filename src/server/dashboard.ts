import { createServerFn } from '@tanstack/react-start'
import { desc, eq, inArray, sql } from 'drizzle-orm'
import { getDb, schema } from '../db'
import { shortCampusName } from '../lib/uitm'
import { getCurrentUser } from './auth'

export interface DashboardOrderRow {
  orderId: number
  gigId: number
  gigTitle: string
  price: number
  status: 'pending' | 'paid' | 'delivered' | 'complete' | 'cancelled'
  sellerId: number
  buyerId: number
  counterpartyName: string
  counterpartyCampus: string
  transactionReference: string | null
  hasReview: boolean
  reviewRating: number | null
  reviewText: string | null
  createdAt: string
}

export interface DashboardGigRow {
  gigId: number
  title: string
  category: string
  price: number
  status: 'active' | 'inactive'
  imageUrl: string | null
  activeOrderCount: number
  reviewCount: number
  avgRating: number
  createdAt: string
}

export interface BuyingStats {
  totalSpent: number
  activeOrders: number
  completedOrders: number
}

export interface SellingStats {
  totalEarned: number
  pendingClearance: number
  ordersToFulfill: number
  activeListings: number
}

export interface MonthlyEarningPoint {
  monthKey: string
  label: string
  shortLabel: string
  amount: number
  orderCount: number
}

export interface GigPerformancePoint {
  gigId: number
  title: string
  revenue: number
  orderCount: number
}

export interface SellerAnalytics {
  clearedEarnings: number
  pendingClearance: number
  monthlyEarnings: MonthlyEarningPoint[]
  gigPerformance: GigPerformancePoint[]
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

export function buildSellerAnalytics(
  sellingOrders: DashboardOrderRow[],
  myGigs: DashboardGigRow[],
  now: Date = new Date(),
): SellerAnalytics {
  const clearedEarnings = sellingOrders
    .filter((o) => o.status === 'complete')
    .reduce((sum, o) => sum + o.price, 0)

  const pendingClearance = sellingOrders
    .filter((o) => o.status === 'paid' || o.status === 'delivered')
    .reduce((sum, o) => sum + o.price, 0)

  const monthlyEarnings: MonthlyEarningPoint[] = []
  const monthBucketMap = new Map<string, MonthlyEarningPoint>()

  for (let offset = 5; offset >= 0; offset -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1)
    const year = d.getFullYear()
    const monthIdx = d.getMonth()
    const monthKey = `${year}-${String(monthIdx + 1).padStart(2, '0')}`
    const shortLabel = SHORT_MONTHS[monthIdx]
    const point: MonthlyEarningPoint = {
      monthKey,
      label: `${shortLabel} ${year}`,
      shortLabel,
      amount: 0,
      orderCount: 0,
    }
    monthlyEarnings.push(point)
    monthBucketMap.set(monthKey, point)
  }

  const revenueOrders = sellingOrders.filter(
    (o) =>
      o.status === 'paid' || o.status === 'delivered' || o.status === 'complete',
  )

  const gigRevenueMap = new Map<
    number,
    { revenue: number; orderCount: number }
  >()

  for (const order of revenueOrders) {
    const created = new Date(order.createdAt)
    if (!Number.isNaN(created.getTime())) {
      const key = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, '0')}`
      const bucket = monthBucketMap.get(key)
      if (bucket) {
        bucket.amount += order.price
        bucket.orderCount += 1
      }
    }

    const existing = gigRevenueMap.get(order.gigId)
    if (existing) {
      existing.revenue += order.price
      existing.orderCount += 1
    } else {
      gigRevenueMap.set(order.gigId, {
        revenue: order.price,
        orderCount: 1,
      })
    }
  }

  const gigPerformance: GigPerformancePoint[] = myGigs
    .filter((g) => g.status === 'active')
    .map((g) => {
      const perf = gigRevenueMap.get(g.gigId)
      return {
        gigId: g.gigId,
        title: g.title,
        revenue: perf?.revenue ?? 0,
        orderCount: perf?.orderCount ?? 0,
      }
    })
    .sort((a, b) => {
      if (b.revenue !== a.revenue) return b.revenue - a.revenue
      if (b.orderCount !== a.orderCount) return b.orderCount - a.orderCount
      return b.gigId - a.gigId
    })
    .slice(0, 5)

  return {
    clearedEarnings,
    pendingClearance,
    monthlyEarnings,
    gigPerformance,
  }
}

export const getDashboardData = createServerFn({ method: 'GET' }).handler(
  async () => {
    const user = await getCurrentUser()
    if (!user || user.role === 'banned' || !user.isVerified) {
      return { authenticated: false as const }
    }

    const db = await getDb()

    const buyingRaw = await db
      .select({
        orderId: schema.orders.orderId,
        gigId: schema.gigs.gigId,
        gigTitle: schema.gigs.title,
        unitPrice: schema.orders.unitPrice,
        gigPrice: schema.gigs.price,
        status: schema.orders.status,
        sellerId: schema.gigs.sellerId,
        buyerId: schema.orders.buyerId,
        sellerName: schema.users.name,
        sellerCampus: schema.users.campus,
        createdAt: schema.orders.createdAt,
      })
      .from(schema.orders)
      .innerJoin(schema.gigs, eq(schema.orders.gigId, schema.gigs.gigId))
      .innerJoin(schema.users, eq(schema.gigs.sellerId, schema.users.userId))
      .where(eq(schema.orders.buyerId, user.userId))
      .orderBy(desc(schema.orders.createdAt), desc(schema.orders.orderId))

    const sellingRaw = await db
      .select({
        orderId: schema.orders.orderId,
        gigId: schema.gigs.gigId,
        gigTitle: schema.gigs.title,
        unitPrice: schema.orders.unitPrice,
        gigPrice: schema.gigs.price,
        status: schema.orders.status,
        sellerId: schema.gigs.sellerId,
        buyerId: schema.orders.buyerId,
        buyerName: schema.users.name,
        buyerCampus: schema.users.campus,
        createdAt: schema.orders.createdAt,
      })
      .from(schema.orders)
      .innerJoin(schema.gigs, eq(schema.orders.gigId, schema.gigs.gigId))
      .innerJoin(schema.users, eq(schema.orders.buyerId, schema.users.userId))
      .where(eq(schema.gigs.sellerId, user.userId))
      .orderBy(desc(schema.orders.createdAt), desc(schema.orders.orderId))

    const allOrderIds = Array.from(
      new Set([
        ...buyingRaw.map((r) => r.orderId),
        ...sellingRaw.map((r) => r.orderId),
      ]),
    )

    const txnByOrder = new Map<number, string>()
    const reviewByOrder = new Map<
      number,
      { rating: number; reviewText: string }
    >()

    if (allOrderIds.length > 0) {
      const txnRows = await db
        .select({
          orderId: schema.transactions.orderId,
          referenceNumber: schema.transactions.referenceNumber,
          createdAt: schema.transactions.createdAt,
        })
        .from(schema.transactions)
        .where(inArray(schema.transactions.orderId, allOrderIds))
        .orderBy(desc(schema.transactions.createdAt))

      for (const txn of txnRows) {
        if (!txnByOrder.has(txn.orderId)) {
          txnByOrder.set(txn.orderId, txn.referenceNumber)
        }
      }

      const revRows = await db
        .select({
          orderId: schema.reviews.orderId,
          rating: schema.reviews.rating,
          reviewText: schema.reviews.reviewText,
        })
        .from(schema.reviews)
        .where(inArray(schema.reviews.orderId, allOrderIds))

      for (const rev of revRows) {
        reviewByOrder.set(rev.orderId, {
          rating: rev.rating,
          reviewText: rev.reviewText,
        })
      }
    }

    const myGigsRaw = await db
      .select({
        gigId: schema.gigs.gigId,
        title: schema.gigs.title,
        category: schema.gigs.category,
        price: schema.gigs.price,
        status: schema.gigs.status,
        imageUrl: schema.gigs.imageUrl,
        createdAt: schema.gigs.createdAt,
      })
      .from(schema.gigs)
      .where(eq(schema.gigs.sellerId, user.userId))
      .orderBy(desc(schema.gigs.createdAt), desc(schema.gigs.gigId))

    const myGigIds = myGigsRaw.map((g) => g.gigId)
    const activeOrderCountByGig = new Map<number, number>()
    const reviewStatsByGig = new Map<
      number,
      { reviewCount: number; avgRating: number }
    >()

    if (myGigIds.length > 0) {
      // Count active orders precisely from sellingRaw (already loaded for this seller)
      for (const sr of sellingRaw) {
        if (
          sr.status === 'pending' ||
          sr.status === 'paid' ||
          sr.status === 'delivered'
        ) {
          activeOrderCountByGig.set(
            sr.gigId,
            (activeOrderCountByGig.get(sr.gigId) ?? 0) + 1,
          )
        }
      }

      const gigReviewRows = await db
        .select({
          gigId: schema.reviews.gigId,
          reviewCount: sql<number>`COUNT(${schema.reviews.reviewId})::int`,
          avgRating: sql<string>`COALESCE(AVG(${schema.reviews.rating}), 0)`,
        })
        .from(schema.reviews)
        .where(inArray(schema.reviews.gigId, myGigIds))
        .groupBy(schema.reviews.gigId)

      for (const rr of gigReviewRows) {
        reviewStatsByGig.set(rr.gigId, {
          reviewCount: Number(rr.reviewCount || 0),
          avgRating: Number.parseFloat(rr.avgRating || '0'),
        })
      }
    }

    const buyingOrders: DashboardOrderRow[] = buyingRaw.map((r) => {
      const review = reviewByOrder.get(r.orderId)
      return {
        orderId: r.orderId,
        gigId: r.gigId,
        gigTitle: r.gigTitle,
        price: Number.parseFloat(r.unitPrice ?? r.gigPrice),
        status: r.status,
        sellerId: r.sellerId,
        buyerId: r.buyerId,
        counterpartyName: r.sellerName,
        counterpartyCampus: shortCampusName(r.sellerCampus),
        transactionReference: txnByOrder.get(r.orderId) ?? null,
        hasReview: Boolean(review),
        reviewRating: review?.rating ?? null,
        reviewText: review?.reviewText ?? null,
        createdAt: r.createdAt.toISOString(),
      }
    })

    const sellingOrders: DashboardOrderRow[] = sellingRaw.map((r) => {
      const review = reviewByOrder.get(r.orderId)
      return {
        orderId: r.orderId,
        gigId: r.gigId,
        gigTitle: r.gigTitle,
        price: Number.parseFloat(r.unitPrice ?? r.gigPrice),
        status: r.status,
        sellerId: r.sellerId,
        buyerId: r.buyerId,
        counterpartyName: r.buyerName,
        counterpartyCampus: shortCampusName(r.buyerCampus),
        transactionReference: txnByOrder.get(r.orderId) ?? null,
        hasReview: Boolean(review),
        reviewRating: review?.rating ?? null,
        reviewText: review?.reviewText ?? null,
        createdAt: r.createdAt.toISOString(),
      }
    })

    const myGigs: DashboardGigRow[] = myGigsRaw.map((g) => {
      const revStats = reviewStatsByGig.get(g.gigId)
      return {
        gigId: g.gigId,
        title: g.title,
        category: g.category,
        price: Number.parseFloat(g.price),
        status: g.status,
        imageUrl: g.imageUrl,
        activeOrderCount: activeOrderCountByGig.get(g.gigId) ?? 0,
        reviewCount: revStats?.reviewCount ?? 0,
        avgRating: revStats?.avgRating ?? 0,
        createdAt: g.createdAt.toISOString(),
      }
    })

    const buyingStats: BuyingStats = {
      totalSpent: buyingOrders
        .filter(
          (o) =>
            o.status === 'paid' ||
            o.status === 'delivered' ||
            o.status === 'complete',
        )
        .reduce((sum, o) => sum + o.price, 0),
      activeOrders: buyingOrders.filter(
        (o) =>
          o.status === 'pending' ||
          o.status === 'paid' ||
          o.status === 'delivered',
      ).length,
      completedOrders: buyingOrders.filter((o) => o.status === 'complete')
        .length,
    }

    const sellerAnalytics = buildSellerAnalytics(sellingOrders, myGigs)

    const sellingStats: SellingStats = {
      totalEarned: sellerAnalytics.clearedEarnings,
      pendingClearance: sellerAnalytics.pendingClearance,
      ordersToFulfill: sellingOrders.filter(
        (o) => o.status === 'paid' || o.status === 'delivered',
      ).length,
      activeListings: myGigs.filter((g) => g.status === 'active').length,
    }

    return {
      authenticated: true as const,
      user,
      buyingOrders,
      sellingOrders,
      myGigs,
      buyingStats,
      sellingStats,
      sellerAnalytics,
    }
  },
)
