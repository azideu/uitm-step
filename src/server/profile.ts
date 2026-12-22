import { createServerFn } from '@tanstack/react-start'
import bcrypt from 'bcryptjs'
import { and, desc, eq, inArray, ne, sql } from 'drizzle-orm'
import { z } from 'zod'
import { getDb, schema } from '../db'
import { getCampusCode, shortCampusName, UITM_CAMPUSES } from '../lib/uitm'
import type { AuthUser } from './auth'
import { createUserSession } from './session'
import { requireVerifiedStudent } from './guard'
import type { GigListItem } from './marketplace'
import { checkRateLimit } from './rateLimit'
import { deleteLocalAvatar, isAllowedAvatarUrl } from './storage'

const VALID_CAMPUS_VALUES = new Set(UITM_CAMPUSES.map((c) => c.value))

export interface PublicProfileUser {
  userId: number
  name: string
  campus: string
  campusShort: string
  campusCode: string
  profilePicture: string | null
  bio: string | null
  isVerified: boolean
  createdAt: string
}

export interface ProfileReviewItem {
  reviewId: number
  gigId: number
  gigTitle: string
  buyerId: number
  buyerName: string
  buyerCampusShort: string
  buyerProfilePicture: string | null
  rating: number
  reviewText: string
  createdAt: string
}

export interface PublicProfileData {
  user: PublicProfileUser
  gigs: GigListItem[]
  reviews: ProfileReviewItem[]
  stats: {
    overallRating: number
    reviewCount: number
    activeGigCount: number
    completedSalesCount: number
  }
}

export type PublicProfileResponse =
  | { status: 'ok'; profile: PublicProfileData }
  | { status: 'not_found' }

export interface SubmittedReportItem {
  reportId: number
  reportedId: number
  reportedName: string
  reportedCampusShort: string
  reason:
    | 'scam'
    | 'fake_payment_proof'
    | 'non_delivery'
    | 'harassment'
    | 'inappropriate_content'
    | 'other'
  details: string | null
  status: 'pending' | 'reviewed' | 'dismissed' | 'banned'
  adminNote: string | null
  createdAt: string
}

export const getPublicProfile = createServerFn({ method: 'GET' })
  .validator(z.object({ userId: z.number().int().positive() }))
  .handler(async ({ data }): Promise<PublicProfileResponse> => {
    const db = await getDb()

    const [user] = await db
      .select({
        userId: schema.users.userId,
        name: schema.users.name,
        campus: schema.users.campus,
        role: schema.users.role,
        profilePicture: schema.users.profilePicture,
        bio: schema.users.bio,
        isVerified: schema.users.isVerified,
        createdAt: schema.users.createdAt,
      })
      .from(schema.users)
      .where(
        and(
          eq(schema.users.userId, data.userId),
          ne(schema.users.role, 'banned'),
        ),
      )
      .limit(1)

    if (!user) {
      return { status: 'not_found' }
    }

    const activeGigs = await db
      .select({
        gigId: schema.gigs.gigId,
        sellerId: schema.gigs.sellerId,
        title: schema.gigs.title,
        description: schema.gigs.description,
        price: schema.gigs.price,
        category: schema.gigs.category,
        imageUrl: schema.gigs.imageUrl,
        youtubeUrl: schema.gigs.youtubeUrl,
        createdAt: schema.gigs.createdAt,
      })
      .from(schema.gigs)
      .where(
        and(
          eq(schema.gigs.sellerId, user.userId),
          eq(schema.gigs.status, 'active'),
        ),
      )
      .orderBy(desc(schema.gigs.createdAt))

    const gigIds = activeGigs.map((g) => g.gigId)

    const [tagRows, gigReviewStats, gigSalesStats, receivedReviews, completedSalesRow] =
      await Promise.all([
        gigIds.length > 0
          ? db
              .select({
                gigId: schema.gigTags.gigId,
                tagName: schema.tags.name,
              })
              .from(schema.gigTags)
              .innerJoin(
                schema.tags,
                eq(schema.gigTags.tagId, schema.tags.tagId),
              )
              .where(inArray(schema.gigTags.gigId, gigIds))
          : Promise.resolve([]),
        gigIds.length > 0
          ? db
              .select({
                gigId: schema.reviews.gigId,
                avgRating: sql<number>`COALESCE(AVG(${schema.reviews.rating})::float, 0)`,
                reviewCount: sql<number>`COUNT(*)::int`,
              })
              .from(schema.reviews)
              .where(inArray(schema.reviews.gigId, gigIds))
              .groupBy(schema.reviews.gigId)
          : Promise.resolve([]),
        gigIds.length > 0
          ? db
              .select({
                gigId: schema.orders.gigId,
                completedOrderCount: sql<number>`COUNT(*)::int`,
              })
              .from(schema.orders)
              .where(
                and(
                  inArray(schema.orders.gigId, gigIds),
                  eq(schema.orders.status, 'complete'),
                ),
              )
              .groupBy(schema.orders.gigId)
          : Promise.resolve([]),
        db
          .select({
            reviewId: schema.reviews.reviewId,
            gigId: schema.reviews.gigId,
            gigTitle: schema.gigs.title,
            buyerId: schema.reviews.buyerId,
            buyerName: schema.users.name,
            buyerCampus: schema.users.campus,
            buyerProfilePicture: schema.users.profilePicture,
            rating: schema.reviews.rating,
            reviewText: schema.reviews.reviewText,
            createdAt: schema.reviews.createdAt,
          })
          .from(schema.reviews)
          .innerJoin(schema.users, eq(schema.reviews.buyerId, schema.users.userId))
          .innerJoin(schema.gigs, eq(schema.reviews.gigId, schema.gigs.gigId))
          .where(eq(schema.reviews.sellerId, user.userId))
          .orderBy(desc(schema.reviews.createdAt)),
        db
          .select({
            count: sql<number>`COUNT(*)::int`,
          })
          .from(schema.orders)
          .innerJoin(schema.gigs, eq(schema.orders.gigId, schema.gigs.gigId))
          .where(
            and(
              eq(schema.gigs.sellerId, user.userId),
              eq(schema.orders.status, 'complete'),
            ),
          ),
      ])

    const tagsByGig = new Map<number, string[]>()
    for (const row of tagRows) {
      const list = tagsByGig.get(row.gigId) ?? []
      list.push(row.tagName)
      tagsByGig.set(row.gigId, list)
    }

    const statsByGig = new Map<
      number,
      { avgRating: number; reviewCount: number }
    >()
    for (const row of gigReviewStats) {
      statsByGig.set(row.gigId, {
        avgRating: Number(row.avgRating) || 0,
        reviewCount: Number(row.reviewCount) || 0,
      })
    }

    const salesByGig = new Map<number, number>()
    for (const row of gigSalesStats) {
      salesByGig.set(row.gigId, Number(row.completedOrderCount) || 0)
    }

    const campusShort = shortCampusName(user.campus)
    const campusCode = getCampusCode(user.campus)

    const formattedGigs: GigListItem[] = activeGigs.map((g) => {
      const st = statsByGig.get(g.gigId)
      return {
        gigId: g.gigId,
        title: g.title,
        description: g.description,
        price: Number(g.price),
        category: g.category,
        imageUrl: g.imageUrl,
        youtubeUrl: g.youtubeUrl,
        createdAt: g.createdAt.toISOString(),
        sellerId: user.userId,
        sellerName: user.name,
        sellerCampus: user.campus,
        sellerCampusShort: campusShort,
        sellerCampusCode: campusCode,
        sellerProfilePicture: user.profilePicture,
        tags: tagsByGig.get(g.gigId) ?? [],
        avgRating: st?.avgRating ?? 0,
        reviewCount: st?.reviewCount ?? 0,
        completedOrderCount: salesByGig.get(g.gigId) ?? 0,
      }
    })

    const formattedReviews: ProfileReviewItem[] = receivedReviews.map((r) => ({
      reviewId: r.reviewId,
      gigId: r.gigId,
      gigTitle: r.gigTitle,
      buyerId: r.buyerId,
      buyerName: r.buyerName,
      buyerCampusShort: shortCampusName(r.buyerCampus),
      buyerProfilePicture: r.buyerProfilePicture,
      rating: r.rating,
      reviewText: r.reviewText,
      createdAt: r.createdAt.toISOString(),
    }))

    const reviewCount = formattedReviews.length
    const overallRating =
      reviewCount > 0
        ? formattedReviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
        : 0

    return {
      status: 'ok',
      profile: {
        user: {
          userId: user.userId,
          name: user.name,
          campus: user.campus,
          campusShort,
          campusCode,
          profilePicture: user.profilePicture,
          bio: user.bio,
          isVerified: user.isVerified,
          createdAt: user.createdAt.toISOString(),
        },
        gigs: formattedGigs,
        reviews: formattedReviews,
        stats: {
          overallRating: Number(overallRating.toFixed(1)),
          reviewCount,
          activeGigCount: formattedGigs.length,
          completedSalesCount: Number(completedSalesRow[0]?.count ?? 0),
        },
      },
    }
  })

export const updateMyProfile = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      name: z
        .string()
        .trim()
        .min(2, 'Full name must be at least 2 characters.')
        .max(100, 'Full name must be 100 characters or fewer.'),
      bio: z
        .string()
        .trim()
        .max(1000, 'Bio must be 1,000 characters or fewer.')
        .optional()
        .default(''),
      campus: z.string().trim().min(2, 'Select your UiTM campus.'),
      profilePicture: z.string().trim().nullable().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const auth = await requireVerifiedStudent()
    if (!auth.ok) {
      return { ok: false as const, error: auth.error }
    }

    if (!VALID_CAMPUS_VALUES.has(data.campus)) {
      return {
        ok: false as const,
        error: 'Select a valid UiTM campus from the list.',
      }
    }

    const db = await getDb()
    let nextPicture = auth.user.profilePicture

    if (data.profilePicture !== undefined) {
      if (data.profilePicture === null || data.profilePicture === '') {
        nextPicture = null
      } else if (
        data.profilePicture === auth.user.profilePicture ||
        isAllowedAvatarUrl(data.profilePicture, auth.user.userId)
      ) {
        nextPicture = data.profilePicture
      } else {
        return {
          ok: false as const,
          error: 'Invalid profile picture reference.',
        }
      }
    }

    const previousPicture = auth.user.profilePicture

    const [updated] = await db
      .update(schema.users)
      .set({
        name: data.name,
        bio: data.bio.length > 0 ? data.bio : null,
        campus: data.campus,
        profilePicture: nextPicture,
      })
      .where(eq(schema.users.userId, auth.user.userId))
      .returning({
        userId: schema.users.userId,
        studentId: schema.users.studentId,
        name: schema.users.name,
        email: schema.users.email,
        campus: schema.users.campus,
        role: schema.users.role,
        isVerified: schema.users.isVerified,
        profilePicture: schema.users.profilePicture,
        bio: schema.users.bio,
      })

    if (previousPicture && previousPicture !== nextPicture) {
      const [otherRef] = await db
        .select({ userId: schema.users.userId })
        .from(schema.users)
        .where(
          and(
            eq(schema.users.profilePicture, previousPicture),
            ne(schema.users.userId, auth.user.userId),
          ),
        )
        .limit(1)

      if (!otherRef) {
        await deleteLocalAvatar(previousPicture, auth.user.userId)
      }
    }

    return {
      ok: true as const,
      user: updated as AuthUser,
    }
  })

export const changeMyPassword = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      currentPassword: z
        .string()
        .min(1, 'Current password is required.')
        .max(128, 'Current password is too long.'),
      newPassword: z
        .string()
        .min(8, 'New password must be at least 8 characters.')
        .max(128, 'New password is too long.'),
    }),
  )
  .handler(async ({ data }) => {
    const auth = await requireVerifiedStudent()
    if (!auth.ok) {
      return { ok: false as const, error: auth.error }
    }

    const rate = checkRateLimit(`change-pw:${auth.user.userId}`, {
      limit: 10,
      windowMs: 600_000,
    })
    if (!rate.allowed) {
      return {
        ok: false as const,
        error: `Too many password attempts. Try again in ${rate.retryAfterSec}s.`,
      }
    }

    const db = await getDb()
    const [row] = await db
      .select({ password: schema.users.password })
      .from(schema.users)
      .where(eq(schema.users.userId, auth.user.userId))
      .limit(1)

    if (!row) {
      return { ok: false as const, error: 'Account not found.' }
    }

    const currentValid = await bcrypt.compare(data.currentPassword, row.password)
    if (!currentValid) {
      return {
        ok: false as const,
        error: 'Current password is incorrect.',
      }
    }

    const sameAsOld = await bcrypt.compare(data.newPassword, row.password)
    if (sameAsOld) {
      return {
        ok: false as const,
        error: 'Choose a new password different from your current password.',
      }
    }

    const hashed = await bcrypt.hash(data.newPassword, 10)
    await db.transaction(async (tx) => {
      await tx
        .update(schema.users)
        .set({ password: hashed })
        .where(eq(schema.users.userId, auth.user.userId))

      await tx
        .delete(schema.sessions)
        .where(eq(schema.sessions.userId, auth.user.userId))
    })

    await createUserSession(auth.user.userId)
    return { ok: true as const }
  })

export const listMySubmittedReports = createServerFn({ method: 'GET' }).handler(
  async () => {
    const auth = await requireVerifiedStudent()
    if (!auth.ok) {
      return { ok: false as const, error: auth.error, reports: [] as SubmittedReportItem[] }
    }

    const db = await getDb()
    const rows = await db
      .select({
        reportId: schema.reports.reportId,
        reportedId: schema.reports.reportedId,
        reportedName: schema.users.name,
        reportedCampus: schema.users.campus,
        reason: schema.reports.reason,
        details: schema.reports.details,
        status: schema.reports.status,
        adminNote: schema.reports.adminNote,
        createdAt: schema.reports.createdAt,
      })
      .from(schema.reports)
      .innerJoin(
        schema.users,
        eq(schema.reports.reportedId, schema.users.userId),
      )
      .where(eq(schema.reports.reporterId, auth.user.userId))
      .orderBy(desc(schema.reports.createdAt))

    const reports: SubmittedReportItem[] = rows.map((r) => ({
      reportId: r.reportId,
      reportedId: r.reportedId,
      reportedName: r.reportedName,
      reportedCampusShort: shortCampusName(r.reportedCampus),
      reason: r.reason,
      details: r.details,
      status: r.status,
      adminNote: r.adminNote,
      createdAt: r.createdAt.toISOString(),
    }))

    return { ok: true as const, reports }
  },
)
