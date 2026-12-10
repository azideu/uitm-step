import { createServerFn } from '@tanstack/react-start'
import { desc, eq } from 'drizzle-orm'
import { getDb, schema } from '../db'
import { shortCampusName } from '../lib/uitm'
import { getCurrentUser } from './auth'

export interface DashboardOrderRow {
  orderId: number
  gigId: number
  gigTitle: string
  price: number
  status: 'pending' | 'paid' | 'delivered' | 'complete' | 'cancelled'
  counterpartyName: string
  counterpartyCampus: string
  createdAt: string
}

export interface DashboardGigRow {
  gigId: number
  title: string
  category: string
  price: number
  status: 'active' | 'inactive'
  createdAt: string
}

export const getDashboardData = createServerFn({ method: 'GET' }).handler(
  async () => {
    const user = await getCurrentUser()
    if (!user) {
      return { authenticated: false as const }
    }

    const db = await getDb()

    const buyingRaw = await db
      .select({
        orderId: schema.orders.orderId,
        gigId: schema.gigs.gigId,
        gigTitle: schema.gigs.title,
        price: schema.gigs.price,
        status: schema.orders.status,
        sellerName: schema.users.name,
        sellerCampus: schema.users.campus,
        createdAt: schema.orders.createdAt,
      })
      .from(schema.orders)
      .innerJoin(schema.gigs, eq(schema.orders.gigId, schema.gigs.gigId))
      .innerJoin(schema.users, eq(schema.gigs.sellerId, schema.users.userId))
      .where(eq(schema.orders.buyerId, user.userId))
      .orderBy(desc(schema.orders.createdAt))

    const sellingRaw = await db
      .select({
        orderId: schema.orders.orderId,
        gigId: schema.gigs.gigId,
        gigTitle: schema.gigs.title,
        price: schema.gigs.price,
        status: schema.orders.status,
        buyerName: schema.users.name,
        buyerCampus: schema.users.campus,
        createdAt: schema.orders.createdAt,
      })
      .from(schema.orders)
      .innerJoin(schema.gigs, eq(schema.orders.gigId, schema.gigs.gigId))
      .innerJoin(schema.users, eq(schema.orders.buyerId, schema.users.userId))
      .where(eq(schema.gigs.sellerId, user.userId))
      .orderBy(desc(schema.orders.createdAt))

    const myGigsRaw = await db
      .select({
        gigId: schema.gigs.gigId,
        title: schema.gigs.title,
        category: schema.gigs.category,
        price: schema.gigs.price,
        status: schema.gigs.status,
        createdAt: schema.gigs.createdAt,
      })
      .from(schema.gigs)
      .where(eq(schema.gigs.sellerId, user.userId))
      .orderBy(desc(schema.gigs.createdAt))

    const buyingOrders: DashboardOrderRow[] = buyingRaw.map((r) => ({
      orderId: r.orderId,
      gigId: r.gigId,
      gigTitle: r.gigTitle,
      price: Number.parseFloat(r.price),
      status: r.status,
      counterpartyName: r.sellerName,
      counterpartyCampus: shortCampusName(r.sellerCampus),
      createdAt: r.createdAt.toISOString(),
    }))

    const sellingOrders: DashboardOrderRow[] = sellingRaw.map((r) => ({
      orderId: r.orderId,
      gigId: r.gigId,
      gigTitle: r.gigTitle,
      price: Number.parseFloat(r.price),
      status: r.status,
      counterpartyName: r.buyerName,
      counterpartyCampus: shortCampusName(r.buyerCampus),
      createdAt: r.createdAt.toISOString(),
    }))

    const myGigs: DashboardGigRow[] = myGigsRaw.map((g) => ({
      gigId: g.gigId,
      title: g.title,
      category: g.category,
      price: Number.parseFloat(g.price),
      status: g.status,
      createdAt: g.createdAt.toISOString(),
    }))

    return {
      authenticated: true as const,
      user,
      buyingOrders,
      sellingOrders,
      myGigs,
    }
  },
)
