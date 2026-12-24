import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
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
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from './notifications'
import {
  createNotification,
  notifyVerifiedAdmins,
  sanitizeNotificationHref,
} from './notify'

describe('server/notifications', () => {
  let studentA: AuthUser
  let studentB: AuthUser
  let adminUser: AuthUser
  let bannedUser: AuthUser

  beforeAll(async () => {
    testDbHandle = await createInMemoryTestDb({ seed: false })
    const db = testDbHandle.db

    const [uA, uB, uAdmin, uBanned] = await db
      .insert(schema.users)
      .values([
        {
          studentId: '2024900001',
          name: 'Student A',
          email: '2024900001@student.uitm.edu.my',
          password: 'hash',
          campus: 'UiTM Shah Alam',
          role: 'student',
          isVerified: true,
        },
        {
          studentId: '2024900002',
          name: 'Student B',
          email: '2024900002@student.uitm.edu.my',
          password: 'hash',
          campus: 'UiTM Puncak Alam',
          role: 'student',
          isVerified: true,
        },
        {
          studentId: '2024900003',
          name: 'Admin One',
          email: '2024900003@student.uitm.edu.my',
          password: 'hash',
          campus: 'UiTM Kuala Terengganu',
          role: 'admin',
          isVerified: true,
        },
        {
          studentId: '2024900004',
          name: 'Banned User',
          email: '2024900004@student.uitm.edu.my',
          password: 'hash',
          campus: 'UiTM Shah Alam',
          role: 'banned',
          isVerified: true,
        },
      ])
      .returning()

    const toAuth = (u: typeof uA): AuthUser => ({
      userId: u.userId,
      studentId: u.studentId,
      name: u.name,
      email: u.email,
      campus: u.campus,
      role: u.role,
      isVerified: u.isVerified,
      profilePicture: null,
      bio: null,
    })

    studentA = toAuth(uA)
    studentB = toAuth(uB)
    adminUser = toAuth(uAdmin)
    bannedUser = toAuth(uBanned)
  })

  afterAll(async () => {
    await testDbHandle.close()
  })

  beforeEach(async () => {
    await testDbHandle.db.delete(schema.notifications)
    mockCurrentUser = null
  })

  it('sanitizes notification hrefs to internal relative paths only', () => {
    expect(sanitizeNotificationHref('/dashboard?mode=selling')).toBe(
      '/dashboard?mode=selling',
    )
    expect(sanitizeNotificationHref('/admin?tab=reports')).toBe(
      '/admin?tab=reports',
    )
    expect(sanitizeNotificationHref('https://evil.example/phish')).toBe('/')
    expect(sanitizeNotificationHref('//evil.example/phish')).toBe('/')
    expect(sanitizeNotificationHref('javascript:alert(1)')).toBe('/')
  })

  it('returns empty state for unauthenticated or banned users', async () => {
    mockCurrentUser = null
    expect(await listMyNotifications()).toEqual({
      authenticated: false,
      unreadCount: 0,
      items: [],
    })

    mockCurrentUser = bannedUser
    expect(await listMyNotifications()).toEqual({
      authenticated: false,
      unreadCount: 0,
      items: [],
    })
  })

  it('lists latest 20 items with accurate unread count and enforces ownership on mark-read', async () => {
    for (let i = 1; i <= 23; i += 1) {
      await createNotification({
        userId: studentA.userId,
        type: 'order_created',
        title: `Order #${i}`,
        body: `Notification body ${i}`,
        href: '/dashboard?mode=selling',
      })
    }

    mockCurrentUser = studentA
    const listA = await listMyNotifications()
    expect(listA.authenticated).toBe(true)
    expect(listA.unreadCount).toBe(23)
    expect(listA.items).toHaveLength(20)
    expect(listA.items[0]?.title).toBe('Order #23')

    const targetId = listA.items[0]!.notificationId

    // Student B cannot mark Student A's notification read
    mockCurrentUser = studentB
    await markNotificationRead({ data: { notificationId: targetId } })
    const [stillUnread] = await testDbHandle.db
      .select({ isRead: schema.notifications.isRead })
      .from(schema.notifications)
      .where(eq(schema.notifications.notificationId, targetId))
      .limit(1)
    expect(stillUnread.isRead).toBe(false)

    // Student A marks one read
    mockCurrentUser = studentA
    await markNotificationRead({ data: { notificationId: targetId } })
    const afterOne = await listMyNotifications()
    expect(afterOne.unreadCount).toBe(22)

    // Create an unread alert for Student B, then Student A marks all read
    await createNotification({
      userId: studentB.userId,
      type: 'review_received',
      title: 'New 5-star review',
      body: 'Great job!',
      href: '/gigs/1',
    })
    await markAllNotificationsRead()
    expect((await listMyNotifications()).unreadCount).toBe(0)

    mockCurrentUser = studentB
    expect((await listMyNotifications()).unreadCount).toBe(1)
  })

  it('notifies only verified admins via notifyVerifiedAdmins', async () => {
    await notifyVerifiedAdmins({
      type: 'report_submitted',
      title: 'New infraction report',
      body: 'Report needs triage.',
      href: '/admin?tab=reports',
    })

    mockCurrentUser = adminUser
    const adminList = await listMyNotifications()
    expect(adminList.unreadCount).toBe(1)
    expect(adminList.items[0]?.href).toBe('/admin?tab=reports')

    mockCurrentUser = studentA
    expect((await listMyNotifications()).unreadCount).toBe(0)

    mockCurrentUser = bannedUser
    expect((await listMyNotifications()).unreadCount).toBe(0)
  })
})
