import { and, eq } from 'drizzle-orm'
import { getDb, schema } from '../db'
import { sendNotificationEmail } from './mail'

export type NotificationType =
  | 'order_created'
  | 'order_paid'
  | 'order_delivered'
  | 'order_completed'
  | 'order_cancelled'
  | 'order_status_admin'
  | 'review_received'
  | 'report_submitted'
  | 'report_resolved'
  | 'appeal_submitted'
  | 'appeal_resolved'
  | 'feedback_submitted'

export function sanitizeNotificationHref(rawHref: string): string {
  const trimmed = rawHref.trim()
  if (!trimmed || trimmed.length > 255) return '/'
  if (!/^\/(?!\/)/.test(trimmed)) return '/'
  return trimmed
}

export async function createNotification(params: {
  userId: number
  type: NotificationType
  title: string
  body: string
  href: string
  email?: { to: string; name: string } | null
}): Promise<void> {
  const safeHref = sanitizeNotificationHref(params.href)
  const title = params.title.trim().slice(0, 140)
  const body = params.body.trim()

  try {
    const db = await getDb()
    await db.insert(schema.notifications).values({
      userId: params.userId,
      type: params.type,
      title,
      body,
      href: safeHref,
      isRead: false,
    })
  } catch (err) {
    console.error('[uitm-step notify] failed to insert notification:', err)
  }

  if (params.email) {
    try {
      await sendNotificationEmail({
        to: params.email.to,
        name: params.email.name,
        title,
        body,
      })
    } catch (err) {
      console.error('[uitm-step notify] failed to send email:', err)
    }
  }
}

export async function notifyVerifiedAdmins(params: {
  type: NotificationType
  title: string
  body: string
  href: string
}): Promise<void> {
  const safeHref = sanitizeNotificationHref(params.href)
  const title = params.title.trim().slice(0, 140)
  const body = params.body.trim()

  try {
    const db = await getDb()
    const admins = await db
      .select({ userId: schema.users.userId })
      .from(schema.users)
      .where(
        and(eq(schema.users.role, 'admin'), eq(schema.users.isVerified, true)),
      )

    if (admins.length === 0) return

    await db.insert(schema.notifications).values(
      admins.map((admin) => ({
        userId: admin.userId,
        type: params.type,
        title,
        body,
        href: safeHref,
        isRead: false,
      })),
    )
  } catch (err) {
    console.error('[uitm-step notify] failed to notify admins:', err)
  }
}
