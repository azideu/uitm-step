import { createServerFn } from '@tanstack/react-start'
import { and, asc, count, desc, eq, gte, ilike, inArray, ne, or, sql } from 'drizzle-orm'
import { z } from 'zod'
import { getDb, schema } from '../db'
import { getCampusCode, getCampusMatchValues, shortCampusName } from '../lib/uitm'
import { getCurrentUser } from './auth'
import { requireVerifiedStudent } from './guard'
import { createNotification } from './notify'
import { checkRateLimit } from './rateLimit'

export type GigSortOption =
  | 'newest'
  | 'best_selling'
  | 'highest_rated'
  | 'price_asc'
  | 'price_desc'

export interface GigListItem {
  gigId: number
  title: string
  description: string
  price: number
  category: string
  imageUrl: string | null
  youtubeUrl: string | null
  createdAt: string
  sellerId: number
  sellerName: string
  sellerCampus: string
  sellerCampusShort: string
  sellerCampusCode: string
  sellerProfilePicture: string | null
  avgRating: number
  reviewCount: number
  completedOrderCount: number
  tags: string[]
}

export interface TagSummary {
  tagId: number
  name: string
  gigCount: number
}

export interface RecentReviewItem {
  reviewId: number
  rating: number
  reviewText: string
  createdAt: string
  gigId: number
  gigTitle: string
  buyerId: number
  buyerName: string
  buyerCampusShort: string
}

const listGigsSchema = z.object({
  search: z.string().optional().default(''),
  campus: z.enum(['local', 'all']).optional(),
  tag: z.string().optional().default(''),
  sort: z
    .enum(['newest', 'best_selling', 'highest_rated', 'price_asc', 'price_desc'])
    .optional()
    .default('newest'),
  page: z.number().int().min(1).optional().default(1),
  limit: z.number().int().min(1).max(48).optional().default(12),
})

async function queryGigs(opts: {
  search: string
  campusFilter: 'local' | 'all'
  userCampus: string | null
  tag: string
  sort?: GigSortOption
  page: number
  limit: number
}): Promise<{ items: GigListItem[]; total: number }> {
  const db = await getDb()
  const conditions = [
    eq(schema.gigs.status, 'active'),
    eq(schema.users.role, 'student'),
    eq(schema.users.isVerified, true),
  ]

  if (opts.campusFilter === 'local' && opts.userCampus) {
    const matchValues = getCampusMatchValues(opts.userCampus)
    if (matchValues.length > 0) {
      conditions.push(inArray(sql`LOWER(${schema.users.campus})`, matchValues))
    }
  }

  const trimmedSearch = opts.search.trim()
  if (trimmedSearch) {
    conditions.push(
      or(
        ilike(schema.gigs.title, `%${trimmedSearch}%`),
        ilike(schema.gigs.description, `%${trimmedSearch}%`),
        ilike(schema.gigs.category, `%${trimmedSearch}%`),
      )!,
    )
  }

  let tagFilteredIds: number[] | null = null
  if (opts.tag.trim()) {
    const matchingTagRows = await db
      .select({ gigId: schema.gigTags.gigId })
      .from(schema.gigTags)
      .innerJoin(schema.tags, eq(schema.gigTags.tagId, schema.tags.tagId))
      .where(eq(schema.tags.name, opts.tag.trim()))
    tagFilteredIds = matchingTagRows.map((r) => r.gigId)
    if (tagFilteredIds.length === 0) {
      return { items: [], total: 0 }
    }
    conditions.push(inArray(schema.gigs.gigId, tagFilteredIds))
  }

  const whereExpr = and(...conditions)

  const [{ total }] = await db
    .select({ total: count() })
    .from(schema.gigs)
    .innerJoin(schema.users, eq(schema.gigs.sellerId, schema.users.userId))
    .where(whereExpr)

  const offset = (opts.page - 1) * opts.limit
  const avgRatingExpr = sql<string>`COALESCE(AVG(${schema.reviews.rating}), 0)`
  const reviewCountExpr = sql<number>`COUNT(${schema.reviews.reviewId})::int`
  const completedOrderCountExpr = sql<number>`(SELECT COUNT(*)::int FROM orders o WHERE o.gig_id = ${schema.gigs.gigId} AND o.status = 'complete')`

  const orderByClauses = (() => {
    switch (opts.sort) {
      case 'best_selling':
        return [
          desc(completedOrderCountExpr),
          desc(reviewCountExpr),
          desc(schema.gigs.createdAt),
          asc(schema.gigs.gigId),
        ]
      case 'highest_rated':
        return [
          desc(avgRatingExpr),
          desc(reviewCountExpr),
          desc(schema.gigs.createdAt),
          asc(schema.gigs.gigId),
        ]
      case 'price_asc':
        return [
          asc(schema.gigs.price),
          desc(schema.gigs.createdAt),
          asc(schema.gigs.gigId),
        ]
      case 'price_desc':
        return [
          desc(schema.gigs.price),
          desc(schema.gigs.createdAt),
          asc(schema.gigs.gigId),
        ]
      default:
        return [desc(schema.gigs.createdAt), asc(schema.gigs.gigId)]
    }
  })()

  const rows = await db
    .select({
      gigId: schema.gigs.gigId,
      title: schema.gigs.title,
      description: schema.gigs.description,
      price: schema.gigs.price,
      category: schema.gigs.category,
      imageUrl: schema.gigs.imageUrl,
      youtubeUrl: schema.gigs.youtubeUrl,
      createdAt: schema.gigs.createdAt,
      sellerId: schema.users.userId,
      sellerName: schema.users.name,
      sellerCampus: schema.users.campus,
      sellerProfilePicture: schema.users.profilePicture,
      avgRating: avgRatingExpr,
      reviewCount: reviewCountExpr,
      completedOrderCount: completedOrderCountExpr,
    })
    .from(schema.gigs)
    .innerJoin(schema.users, eq(schema.gigs.sellerId, schema.users.userId))
    .leftJoin(schema.reviews, eq(schema.gigs.gigId, schema.reviews.gigId))
    .where(whereExpr)
    .groupBy(
      schema.gigs.gigId,
      schema.users.userId,
      schema.users.name,
      schema.users.campus,
      schema.users.profilePicture,
    )
    .orderBy(...orderByClauses)
    .limit(opts.limit)
    .offset(offset)

  const gigIds = rows.map((r) => r.gigId)
  const tagMap = new Map<number, string[]>()

  if (gigIds.length > 0) {
    const tagRows = await db
      .select({
        gigId: schema.gigTags.gigId,
        tagName: schema.tags.name,
      })
      .from(schema.gigTags)
      .innerJoin(schema.tags, eq(schema.gigTags.tagId, schema.tags.tagId))
      .where(inArray(schema.gigTags.gigId, gigIds))

    for (const tr of tagRows) {
      const list = tagMap.get(tr.gigId) ?? []
      list.push(tr.tagName)
      tagMap.set(tr.gigId, list)
    }
  }

  const items: GigListItem[] = rows.map((r) => ({
    gigId: r.gigId,
    title: r.title,
    description: r.description,
    price: Number.parseFloat(r.price),
    category: r.category,
    imageUrl: r.imageUrl,
    youtubeUrl: r.youtubeUrl,
    createdAt: r.createdAt.toISOString(),
    sellerId: r.sellerId,
    sellerName: r.sellerName,
    sellerCampus: r.sellerCampus,
    sellerCampusShort: shortCampusName(r.sellerCampus),
    sellerCampusCode: getCampusCode(r.sellerCampus),
    sellerProfilePicture: r.sellerProfilePicture,
    avgRating: Number.parseFloat(r.avgRating || '0'),
    reviewCount: Number(r.reviewCount || 0),
    completedOrderCount: Number(r.completedOrderCount || 0),
    tags: tagMap.get(r.gigId) ?? [],
  }))

  return { items, total: Number(total) }
}

export const listGigs = createServerFn({ method: 'GET' })
  .validator(listGigsSchema)
  .handler(async ({ data }) => {
    const user = await getCurrentUser()
    const campusExplicit = data.campus !== undefined
    let effectiveCampusScope: 'local' | 'all' = user
      ? (data.campus ?? 'local')
      : 'all'
    let didFallbackToAll = false

    let result = await queryGigs({
      search: data.search,
      campusFilter: effectiveCampusScope,
      userCampus: user?.campus ?? null,
      tag: data.tag,
      sort: data.sort,
      page: data.page,
      limit: data.limit,
    })

    if (
      effectiveCampusScope === 'local' &&
      !campusExplicit &&
      user &&
      result.total === 0
    ) {
      effectiveCampusScope = 'all'
      didFallbackToAll = true
      result = await queryGigs({
        search: data.search,
        campusFilter: 'all',
        userCampus: user.campus,
        tag: data.tag,
        sort: data.sort,
        page: data.page,
        limit: data.limit,
      })
    }

    const totalPages = Math.max(1, Math.ceil(result.total / data.limit))
    return {
      items: result.items,
      total: result.total,
      page: data.page,
      totalPages,
      effectiveCampusScope,
      didFallbackToAll,
      userCampus: user?.campus ?? null,
      userCampusShort: user ? shortCampusName(user.campus) : null,
    }
  })

export const getFeaturedGigs = createServerFn({ method: 'GET' }).handler(
  async () => {
    const { items } = await queryGigs({
      search: '',
      campusFilter: 'all',
      userCampus: null,
      tag: '',
      page: 1,
      limit: 27,
    })

    const priorityTitles = [
      'Web Development Fixes',
      'Logo Design for FYP',
      'Calculus Tutoring',
      'Mobile App UI Design',
    ]

    const featured: GigListItem[] = []
    for (const title of priorityTitles) {
      const match = items.find((g) => g.title === title)
      if (match) featured.push(match)
    }

    for (const item of items) {
      if (featured.length >= 4) break
      if (!featured.some((f) => f.gigId === item.gigId)) {
        featured.push(item)
      }
    }

    return featured
  },
)

export const listTags = createServerFn({ method: 'GET' }).handler(
  async (): Promise<TagSummary[]> => {
    const db = await getDb()
    const rows = await db
      .select({
        tagId: schema.tags.tagId,
        name: schema.tags.name,
        gigCount: sql<number>`COUNT(${schema.gigTags.gigId})::int`,
      })
      .from(schema.tags)
      .leftJoin(schema.gigTags, eq(schema.tags.tagId, schema.gigTags.tagId))
      .groupBy(schema.tags.tagId, schema.tags.name)
      .orderBy(asc(schema.tags.name))

    return rows.map((r) => ({
      tagId: r.tagId,
      name: r.name,
      gigCount: Number(r.gigCount || 0),
    }))
  },
)

export const getGigById = createServerFn({ method: 'GET' })
  .validator(z.object({ gigId: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const db = await getDb()
    const rows = await db
      .select({
        gigId: schema.gigs.gigId,
        title: schema.gigs.title,
        description: schema.gigs.description,
        price: schema.gigs.price,
        category: schema.gigs.category,
        status: schema.gigs.status,
        imageUrl: schema.gigs.imageUrl,
        youtubeUrl: schema.gigs.youtubeUrl,
        createdAt: schema.gigs.createdAt,
        sellerId: schema.users.userId,
        sellerName: schema.users.name,
        sellerCampus: schema.users.campus,
        sellerBio: schema.users.bio,
        sellerProfilePicture: schema.users.profilePicture,
      })
      .from(schema.gigs)
      .innerJoin(schema.users, eq(schema.gigs.sellerId, schema.users.userId))
      .where(
        and(
          eq(schema.gigs.gigId, data.gigId),
          ne(schema.users.role, 'banned'),
          eq(schema.users.isVerified, true),
        ),
      )
      .limit(1)

    const gig = rows[0]
    if (!gig) return null

    const tagRows = await db
      .select({ tagId: schema.tags.tagId, name: schema.tags.name })
      .from(schema.gigTags)
      .innerJoin(schema.tags, eq(schema.gigTags.tagId, schema.tags.tagId))
      .where(eq(schema.gigTags.gigId, gig.gigId))

    const reviewRows = await db
      .select({
        reviewId: schema.reviews.reviewId,
        rating: schema.reviews.rating,
        reviewText: schema.reviews.reviewText,
        createdAt: schema.reviews.createdAt,
        buyerName: schema.users.name,
        buyerCampus: schema.users.campus,
      })
      .from(schema.reviews)
      .innerJoin(schema.users, eq(schema.reviews.buyerId, schema.users.userId))
      .where(eq(schema.reviews.gigId, gig.gigId))
      .orderBy(desc(schema.reviews.createdAt))

    const avgRating =
      reviewRows.length > 0
        ? reviewRows.reduce((sum, r) => sum + r.rating, 0) / reviewRows.length
        : 0

    return {
      gigId: gig.gigId,
      title: gig.title,
      description: gig.description,
      price: Number.parseFloat(gig.price),
      category: gig.category,
      status: gig.status,
      imageUrl: gig.imageUrl,
      youtubeUrl: gig.youtubeUrl,
      createdAt: gig.createdAt.toISOString(),
      sellerId: gig.sellerId,
      sellerName: gig.sellerName,
      sellerCampus: gig.sellerCampus,
      sellerCampusShort: shortCampusName(gig.sellerCampus),
      sellerCampusCode: getCampusCode(gig.sellerCampus),
      sellerBio: gig.sellerBio,
      sellerProfilePicture: gig.sellerProfilePicture,
      tagIds: tagRows.map((t) => t.tagId),
      tags: tagRows.map((t) => t.name),
      avgRating,
      reviewCount: reviewRows.length,
      reviews: reviewRows.map((r) => ({
        reviewId: r.reviewId,
        rating: r.rating,
        reviewText: r.reviewText,
        createdAt: r.createdAt.toISOString(),
        buyerName: r.buyerName,
        buyerCampusShort: shortCampusName(r.buyerCampus),
      })),
    }
  })

export const createOrderForGig = createServerFn({ method: 'POST' })
  .validator(z.object({ gigId: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const auth = await requireVerifiedStudent()
    if (!auth.ok) {
      return {
        ok: false as const,
        error: auth.error,
      }
    }
    const { user } = auth

    const rate = checkRateLimit(`create-order:${user.userId}`, {
      limit: 20,
      windowMs: 600_000,
    })
    if (!rate.allowed) {
      return {
        ok: false as const,
        error: `Too many order requests. Try again in ${rate.retryAfterSec}s.`,
      }
    }

    const db = await getDb()
    const [gig] = await db
      .select({
        gigId: schema.gigs.gigId,
        gigTitle: schema.gigs.title,
        sellerId: schema.gigs.sellerId,
        price: schema.gigs.price,
        status: schema.gigs.status,
        sellerRole: schema.users.role,
        sellerVerified: schema.users.isVerified,
        sellerName: schema.users.name,
        sellerEmail: schema.users.email,
      })
      .from(schema.gigs)
      .innerJoin(schema.users, eq(schema.gigs.sellerId, schema.users.userId))
      .where(eq(schema.gigs.gigId, data.gigId))
      .limit(1)

    if (!gig || gig.sellerRole === 'banned' || !gig.sellerVerified) {
      return { ok: false as const, error: 'Listing not found.' }
    }
    if (gig.status !== 'active') {
      return {
        ok: false as const,
        error: 'This listing is currently paused or unavailable.',
      }
    }
    if (gig.sellerId === user.userId) {
      return {
        ok: false as const,
        error: 'You cannot place an order on your own student listing.',
      }
    }

    const existing = await db
      .select({ orderId: schema.orders.orderId })
      .from(schema.orders)
      .where(
        and(
          eq(schema.orders.buyerId, user.userId),
          eq(schema.orders.gigId, gig.gigId),
          inArray(schema.orders.status, ['pending', 'paid']),
        ),
      )
      .limit(1)

    if (existing.length > 0) {
      return {
        ok: false as const,
        error: 'You already have an active order for this gig.',
      }
    }

    const [created] = await db
      .insert(schema.orders)
      .values({
        buyerId: user.userId,
        gigId: gig.gigId,
        unitPrice: gig.price,
        status: 'pending',
      })
      .returning({ orderId: schema.orders.orderId })

    await createNotification({
      userId: gig.sellerId,
      type: 'order_created',
      title: `New order #${created.orderId}`,
      body: `${user.name} placed an order for "${gig.gigTitle}".`,
      href: '/dashboard?mode=selling',
      email: { to: gig.sellerEmail, name: gig.sellerName },
    })

    return { ok: true as const, orderId: created.orderId }
  })

export const listRecentReviews = createServerFn({ method: 'GET' }).handler(
  async (): Promise<RecentReviewItem[]> => {
    const db = await getDb()
    const rows = await db
      .select({
        reviewId: schema.reviews.reviewId,
        rating: schema.reviews.rating,
        reviewText: schema.reviews.reviewText,
        createdAt: schema.reviews.createdAt,
        gigId: schema.gigs.gigId,
        gigTitle: schema.gigs.title,
        buyerId: schema.users.userId,
        buyerName: schema.users.name,
        buyerCampus: schema.users.campus,
      })
      .from(schema.reviews)
      .innerJoin(schema.users, eq(schema.reviews.buyerId, schema.users.userId))
      .innerJoin(schema.gigs, eq(schema.reviews.gigId, schema.gigs.gigId))
      .where(
        and(
          gte(schema.reviews.rating, 4),
          eq(schema.gigs.status, 'active'),
          eq(schema.users.isVerified, true),
        ),
      )
      .orderBy(
        desc(schema.reviews.rating),
        desc(schema.reviews.createdAt),
        desc(schema.reviews.reviewId),
      )
      .limit(10)

    return rows.map((row) => ({
      reviewId: row.reviewId,
      rating: row.rating,
      reviewText: row.reviewText,
      createdAt: row.createdAt.toISOString(),
      gigId: row.gigId,
      gigTitle: row.gigTitle,
      buyerId: row.buyerId,
      buyerName: row.buyerName,
      buyerCampusShort: shortCampusName(row.buyerCampus),
    }))
  },
)
