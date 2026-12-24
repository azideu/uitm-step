import { createServerFn } from '@tanstack/react-start'
import { and, count, desc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { getDb, schema } from '../db'
import { getCurrentUser } from './auth'
import type { NotificationType } from './notify'

export type { NotificationType }

export interface NotificationItem {
  notificationId: number
  type: NotificationType
  title: string
  body: string
  href: string
  isRead: boolean
  createdAt: string
}

export const listMyNotifications = createServerFn({ method: 'GET' }).handler(
  async () => {
    const user = await getCurrentUser()
    if (!user || !user.isVerified || user.role === 'banned') {
      return {
        authenticated: false as const,
        unreadCount: 0,
        items: [] as NotificationItem[],
      }
    }

    const db = await getDb()
    const [rows, unreadResult] = await Promise.all([
      db
        .select({
          notificationId: schema.notifications.notificationId,
          type: schema.notifications.type,
          title: schema.notifications.title,
          body: schema.notifications.body,
          href: schema.notifications.href,
          isRead: schema.notifications.isRead,
          createdAt: schema.notifications.createdAt,
        })
        .from(schema.notifications)
        .where(eq(schema.notifications.userId, user.userId))
        .orderBy(
          desc(schema.notifications.createdAt),
          desc(schema.notifications.notificationId),
        )
        .limit(20),
      db
        .select({ value: count() })
        .from(schema.notifications)
        .where(
          and(
            eq(schema.notifications.userId, user.userId),
            eq(schema.notifications.isRead, false),
          ),
        ),
    ])

    return {
      authenticated: true as const,
      unreadCount: Number(unreadResult[0]?.value ?? 0),
      items: rows.map((row) => ({
        notificationId: row.notificationId,
        type: row.type,
        title: row.title,
        body: row.body,
        href: row.href,
        isRead: row.isRead,
        createdAt: row.createdAt.toISOString(),
      })),
    }
  },
)

export const markNotificationRead = createServerFn({ method: 'POST' })
  .validator(z.object({ notificationId: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const user = await getCurrentUser()
    if (!user || !user.isVerified || user.role === 'banned') {
      return { ok: false as const }
    }

    const db = await getDb()
    await db
      .update(schema.notifications)
      .set({ isRead: true })
      .where(
        and(
          eq(schema.notifications.notificationId, data.notificationId),
          eq(schema.notifications.userId, user.userId),
        ),
      )

    return { ok: true as const }
  })

export const markAllNotificationsRead = createServerFn({
  method: 'POST',
}).handler(async () => {
  const user = await getCurrentUser()
  if (!user || !user.isVerified || user.role === 'banned') {
    return { ok: false as const }
  }

  const db = await getDb()
  await db
    .update(schema.notifications)
    .set({ isRead: true })
    .where(
      and(
        eq(schema.notifications.userId, user.userId),
        eq(schema.notifications.isRead, false),
      ),
    )

  return { ok: true as const }
})
