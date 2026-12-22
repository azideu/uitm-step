import { createServerFn } from '@tanstack/react-start'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { z } from 'zod'
import { getDb, schema } from '../db'
import { extractYouTubeVideoId } from '../lib/uitm'
import { requireVerifiedStudent } from './guard'
import { checkRateLimit } from './rateLimit'
import { isAllowedGigImageUrl } from './storage'

const gigInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, 'Title must be at least 5 characters.')
    .max(120, 'Title cannot exceed 120 characters.'),
  category: z.enum([
    'Tech',
    'Creative',
    'Writing',
    'Education',
    'Admin',
    'Other',
  ]),
  price: z.coerce
    .number()
    .min(1, 'Minimum price is RM 1.00.')
    .max(9999, 'Maximum price is RM 9,999.00.'),
  description: z
    .string()
    .trim()
    .min(20, 'Describe your service in at least 20 characters.')
    .max(3000, 'Description cannot exceed 3,000 characters.'),
  imageUrl: z
    .string()
    .trim()
    .max(255)
    .nullable()
    .optional()
    .refine(
      (val) => {
        if (!val) return true
        return isAllowedGigImageUrl(val)
      },
      {
        message:
          'Cover image path must be an uploaded cover image or built-in asset.',
      },
    ),
  youtubeUrl: z
    .string()
    .trim()
    .max(255)
    .nullable()
    .optional()
    .refine(
      (val) => {
        if (!val) return true
        return extractYouTubeVideoId(val) !== null
      },
      { message: 'Enter a valid YouTube video URL (watch, youtu.be, or shorts).' },
    ),
  tagIds: z.array(z.number().int().positive()).max(8).default([]),
})

export const createGig = createServerFn({ method: 'POST' })
  .validator(gigInputSchema)
  .handler(async ({ data }) => {
    const auth = await requireVerifiedStudent()
    if (!auth.ok) {
      return { ok: false as const, error: auth.error }
    }
    const { user } = auth

    const rate = checkRateLimit(`create-gig:${user.userId}`, {
      limit: 15,
      windowMs: 600_000,
    })
    if (!rate.allowed) {
      return {
        ok: false as const,
        error: `Too many listings created recently. Try again in ${rate.retryAfterSec}s.`,
      }
    }

    const db = await getDb()
    const uniqueTagIds = Array.from(new Set(data.tagIds))
    const validTagIds =
      uniqueTagIds.length > 0
        ? (
            await db
              .select({ tagId: schema.tags.tagId })
              .from(schema.tags)
              .where(inArray(schema.tags.tagId, uniqueTagIds))
          ).map((r) => r.tagId)
        : []

    const createdGigId = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(schema.gigs)
        .values({
          sellerId: user.userId,
          title: data.title,
          description: data.description,
          price: data.price.toFixed(2),
          category: data.category,
          status: 'active',
          imageUrl: data.imageUrl || null,
          youtubeUrl: data.youtubeUrl || null,
        })
        .returning({ gigId: schema.gigs.gigId })

      if (validTagIds.length > 0) {
        await tx
          .insert(schema.gigTags)
          .values(validTagIds.map((tagId) => ({ gigId: inserted.gigId, tagId })))
      }

      return inserted.gigId
    })

    return {
      ok: true as const,
      gigId: createdGigId,
    }
  })

export interface EditableGigData {
  gigId: number
  title: string
  category: string
  price: number
  description: string
  status: 'active' | 'inactive'
  imageUrl: string | null
  youtubeUrl: string | null
  tagIds: number[]
}

export type GetGigForEditResult =
  | { status: 'unauthenticated' }
  | { status: 'forbidden'; error: string }
  | { status: 'ok'; gig: EditableGigData }

export const getGigForEdit = createServerFn({ method: 'GET' })
  .validator(z.object({ gigId: z.number().int().positive() }))
  .handler(async ({ data }): Promise<GetGigForEditResult> => {
    const auth = await requireVerifiedStudent()
    if (!auth.ok) {
      const isSignedOut = auth.error.startsWith('Sign in')
      return isSignedOut
        ? { status: 'unauthenticated' as const }
        : { status: 'forbidden' as const, error: auth.error }
    }

    const db = await getDb()
    const [gig] = await db
      .select()
      .from(schema.gigs)
      .where(eq(schema.gigs.gigId, data.gigId))
      .limit(1)

    if (!gig || gig.sellerId !== auth.user.userId) {
      return {
        status: 'forbidden' as const,
        error: 'Listing not found or you do not have permission to edit it.',
      }
    }

    const tagRows = await db
      .select({ tagId: schema.gigTags.tagId })
      .from(schema.gigTags)
      .where(eq(schema.gigTags.gigId, gig.gigId))

    const editable: EditableGigData = {
      gigId: gig.gigId,
      title: gig.title,
      category: gig.category,
      price: Number.parseFloat(gig.price),
      description: gig.description,
      status: gig.status,
      imageUrl: gig.imageUrl,
      youtubeUrl: gig.youtubeUrl,
      tagIds: tagRows.map((t) => t.tagId),
    }

    return {
      status: 'ok' as const,
      gig: editable,
    }
  })

export const updateGig = createServerFn({ method: 'POST' })
  .validator(
    gigInputSchema.extend({
      gigId: z.number().int().positive(),
    }),
  )
  .handler(async ({ data }) => {
    const auth = await requireVerifiedStudent()
    if (!auth.ok) {
      return { ok: false as const, error: auth.error }
    }

    const db = await getDb()
    const [existing] = await db
      .select({ gigId: schema.gigs.gigId, sellerId: schema.gigs.sellerId })
      .from(schema.gigs)
      .where(eq(schema.gigs.gigId, data.gigId))
      .limit(1)

    if (!existing || existing.sellerId !== auth.user.userId) {
      return {
        ok: false as const,
        error: 'Listing not found or you do not have permission to edit it.',
      }
    }

    const uniqueTagIds = Array.from(new Set(data.tagIds))
    const validTagIds =
      uniqueTagIds.length > 0
        ? (
            await db
              .select({ tagId: schema.tags.tagId })
              .from(schema.tags)
              .where(inArray(schema.tags.tagId, uniqueTagIds))
          ).map((r) => r.tagId)
        : []

    await db.transaction(async (tx) => {
      await tx
        .update(schema.gigs)
        .set({
          title: data.title,
          description: data.description,
          price: data.price.toFixed(2),
          category: data.category,
          imageUrl: data.imageUrl || null,
          youtubeUrl: data.youtubeUrl || null,
        })
        .where(eq(schema.gigs.gigId, existing.gigId))

      await tx
        .delete(schema.gigTags)
        .where(eq(schema.gigTags.gigId, existing.gigId))

      if (validTagIds.length > 0) {
        await tx
          .insert(schema.gigTags)
          .values(validTagIds.map((tagId) => ({ gigId: existing.gigId, tagId })))
      }
    })

    return {
      ok: true as const,
      gigId: existing.gigId,
    }
  })

export const toggleGigStatus = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      gigId: z.number().int().positive(),
      status: z.enum(['active', 'inactive']),
    }),
  )
  .handler(async ({ data }) => {
    const auth = await requireVerifiedStudent()
    if (!auth.ok) {
      return { ok: false as const, error: auth.error }
    }

    const db = await getDb()
    const [existing] = await db
      .select({ gigId: schema.gigs.gigId, sellerId: schema.gigs.sellerId })
      .from(schema.gigs)
      .where(eq(schema.gigs.gigId, data.gigId))
      .limit(1)

    if (!existing || existing.sellerId !== auth.user.userId) {
      return {
        ok: false as const,
        error: 'Listing not found or unauthorized.',
      }
    }

    await db
      .update(schema.gigs)
      .set({ status: data.status })
      .where(eq(schema.gigs.gigId, existing.gigId))

    const [{ activeOrderCount }] = await db
      .select({
        activeOrderCount: sql<number>`COUNT(${schema.orders.orderId})::int`,
      })
      .from(schema.orders)
      .where(
        and(
          eq(schema.orders.gigId, existing.gigId),
          inArray(schema.orders.status, ['pending', 'paid', 'delivered']),
        ),
      )

    return {
      ok: true as const,
      status: data.status,
      activeOrderCount: Number(activeOrderCount || 0),
    }
  })
