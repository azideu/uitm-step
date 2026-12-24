import { createServerFn } from '@tanstack/react-start'
import { desc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { getDb, schema } from '../db'
import { shortCampusName } from '../lib/uitm'
import { getCurrentUser } from './auth'
import { requireBannedUser } from './guard'
import { notifyVerifiedAdmins } from './notify'
import { checkRateLimit } from './rateLimit'

export interface BanAppealView {
  appealId: number
  content: string
  status: 'pending' | 'approved' | 'rejected'
  adminNote: string | null
  createdAt: string
}

export type BannedStatusResponse =
  | { status: 'unauthenticated' }
  | { status: 'not_banned'; role: 'student' | 'admin' }
  | {
      status: 'banned'
      user: {
        userId: number
        name: string
        email: string
        studentId: string
        campusShort: string
      }
      appeal: BanAppealView | null
    }

function toAppealView(row: {
  appealId: number
  content: string
  status: 'pending' | 'approved' | 'rejected'
  adminNote: string | null
  createdAt: Date
}): BanAppealView {
  return {
    appealId: row.appealId,
    content: row.content,
    status: row.status,
    adminNote: row.adminNote,
    createdAt: row.createdAt.toISOString(),
  }
}

export const getMyBanStatus = createServerFn({ method: 'GET' }).handler(
  async (): Promise<BannedStatusResponse> => {
    const user = await getCurrentUser()
    if (!user) {
      return { status: 'unauthenticated' }
    }
    if (user.role !== 'banned') {
      return { status: 'not_banned', role: user.role }
    }

    const db = await getDb()
    const [latest] = await db
      .select({
        appealId: schema.banAppeals.appealId,
        content: schema.banAppeals.content,
        status: schema.banAppeals.status,
        adminNote: schema.banAppeals.adminNote,
        createdAt: schema.banAppeals.createdAt,
      })
      .from(schema.banAppeals)
      .where(eq(schema.banAppeals.userId, user.userId))
      .orderBy(desc(schema.banAppeals.createdAt), desc(schema.banAppeals.appealId))
      .limit(1)

    // If a prior appeal was approved and the student was later re-suspended,
    // allow a fresh one-time appeal for the current suspension.
    const activeAppeal =
      latest && latest.status !== 'approved' ? toAppealView(latest) : null

    return {
      status: 'banned',
      user: {
        userId: user.userId,
        name: user.name,
        email: user.email,
        studentId: user.studentId,
        campusShort: shortCampusName(user.campus),
      },
      appeal: activeAppeal,
    }
  },
)

export const submitBanAppeal = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      content: z
        .string()
        .trim()
        .min(10, 'Please explain your appeal in at least 10 characters.')
        .max(2000, 'Appeal must be 2000 characters or fewer.'),
    }),
  )
  .handler(async ({ data }) => {
    const guard = await requireBannedUser()
    if (!guard.ok) {
      return { ok: false as const, error: guard.error }
    }

    const rate = checkRateLimit(`appeal:${guard.user.userId}`, {
      limit: 5,
      windowMs: 600_000,
    })
    if (!rate.allowed) {
      return {
        ok: false as const,
        error: `Too many appeal submissions. Try again in ${rate.retryAfterSec}s.`,
      }
    }

    const db = await getDb()
    const [latest] = await db
      .select({
        appealId: schema.banAppeals.appealId,
        status: schema.banAppeals.status,
      })
      .from(schema.banAppeals)
      .where(eq(schema.banAppeals.userId, guard.user.userId))
      .orderBy(desc(schema.banAppeals.createdAt), desc(schema.banAppeals.appealId))
      .limit(1)

    if (latest?.status === 'pending') {
      return {
        ok: false as const,
        error: 'You already have a pending appeal under review.',
      }
    }
    if (latest?.status === 'rejected') {
      return {
        ok: false as const,
        error:
          'Your final appeal has already been rejected. This decision is permanent.',
      }
    }

    const [created] = await db
      .insert(schema.banAppeals)
      .values({
        userId: guard.user.userId,
        content: data.content,
        status: 'pending',
      })
      .returning({
        appealId: schema.banAppeals.appealId,
        content: schema.banAppeals.content,
        status: schema.banAppeals.status,
        adminNote: schema.banAppeals.adminNote,
        createdAt: schema.banAppeals.createdAt,
      })

    await notifyVerifiedAdmins({
      type: 'appeal_submitted',
      title: 'New ban appeal submitted',
      body: `${guard.user.name} (${guard.user.studentId}) submitted a suspension appeal.`,
      href: '/admin?tab=appeals',
    })

    return {
      ok: true as const,
      appeal: toAppealView(created),
    }
  })
