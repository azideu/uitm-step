import { createServerFn } from '@tanstack/react-start'
import { and, asc, desc, eq, inArray, or } from 'drizzle-orm'
import { z } from 'zod'
import { getDb, schema } from '../db'
import { getCampusCode, shortCampusName } from '../lib/uitm'
import { getCurrentUser } from './auth'
import { requireVerifiedStudent } from './guard'
import { notifyVerifiedAdmins } from './notify'
import { checkRateLimit } from './rateLimit'

export const TYPING_WINDOW_MS = 6_000

export const REPORT_REASON_VALUES = [
  'scam',
  'fake_payment_proof',
  'non_delivery',
  'harassment',
  'inappropriate_content',
  'other',
] as const

export type ReportReason = (typeof REPORT_REASON_VALUES)[number]

export interface ChatContact {
  userId: number
  name: string
  campus: string | null
  campusShort: string
  campusCode: string
  profilePicture: string | null
  lastMessage: string | null
  lastMessageAt: string | null
  lastMessageIsMine: boolean
  unreadCount: number
}

export interface ChatMessage {
  messageId: number
  senderId: number
  receiverId: number
  content: string
  status: 'sent' | 'delivered'
  isRead: boolean
  isMine: boolean
  createdAt: string
}

export interface ChatActiveOrder {
  orderId: number
  gigId: number
  gigTitle: string
  price: number
  status: 'pending' | 'paid' | 'delivered'
  myRole: 'buyer' | 'seller'
  totalActiveCount: number
}

export interface ChatPartnerInfo {
  userId: number
  name: string
  campus: string | null
  campusShort: string
  campusCode: string
  profilePicture: string | null
}

export const getUnreadMessageCount = createServerFn({ method: 'GET' }).handler(
  async () => {
    const user = await getCurrentUser()
    if (!user || user.role !== 'student' || !user.isVerified) {
      return { count: 0 }
    }

    const db = await getDb()
    const unread = await db
      .select({ messageId: schema.messages.messageId })
      .from(schema.messages)
      .where(
        and(
          eq(schema.messages.receiverId, user.userId),
          eq(schema.messages.isRead, false),
        ),
      )

    return { count: unread.length }
  },
)

const listConversationsInput = z
  .object({
    ensurePartnerId: z.number().int().positive().optional(),
  })
  .optional()

export const listConversations = createServerFn({ method: 'GET' })
  .validator(listConversationsInput)
  .handler(async ({ data }) => {
    const guard = await requireVerifiedStudent()
    if (!guard.ok) {
      return { status: 'forbidden' as const, error: guard.error }
    }

    const me = guard.user
    const db = await getDb()

    const allMessages = await db
      .select({
        messageId: schema.messages.messageId,
        senderId: schema.messages.senderId,
        receiverId: schema.messages.receiverId,
        content: schema.messages.content,
        isRead: schema.messages.isRead,
        createdAt: schema.messages.createdAt,
      })
      .from(schema.messages)
      .where(
        or(
          eq(schema.messages.senderId, me.userId),
          eq(schema.messages.receiverId, me.userId),
        ),
      )
      .orderBy(desc(schema.messages.createdAt), desc(schema.messages.messageId))

    const peerMeta = new Map<
      number,
      {
        lastMessage: string
        lastMessageAt: string
        lastMessageIsMine: boolean
        unreadCount: number
      }
    >()

    for (const msg of allMessages) {
      const peerId = msg.senderId === me.userId ? msg.receiverId : msg.senderId
      if (peerId === me.userId) continue

      const existing = peerMeta.get(peerId)
      const isIncomingUnread = msg.receiverId === me.userId && !msg.isRead
      if (!existing) {
        peerMeta.set(peerId, {
          lastMessage: msg.content,
          lastMessageAt: msg.createdAt.toISOString(),
          lastMessageIsMine: msg.senderId === me.userId,
          unreadCount: isIncomingUnread ? 1 : 0,
        })
      } else if (isIncomingUnread) {
        existing.unreadCount += 1
      }
    }

    const peerIds = Array.from(peerMeta.keys())
    const ensurePartnerId =
      data?.ensurePartnerId && data.ensurePartnerId !== me.userId
        ? data.ensurePartnerId
        : undefined

    if (ensurePartnerId && !peerMeta.has(ensurePartnerId)) {
      peerIds.unshift(ensurePartnerId)
    }

    if (peerIds.length === 0) {
      return {
        status: 'ok' as const,
        conversations: [] as ChatContact[],
      }
    }

    const usersRows = await db
      .select({
        userId: schema.users.userId,
        name: schema.users.name,
        campus: schema.users.campus,
        profilePicture: schema.users.profilePicture,
        role: schema.users.role,
      })
      .from(schema.users)
      .where(inArray(schema.users.userId, peerIds))

    const userMap = new Map(usersRows.map((u) => [u.userId, u]))
    const conversations: ChatContact[] = []

    for (const pid of peerIds) {
      const u = userMap.get(pid)
      if (!u) continue
      const meta = peerMeta.get(pid)
      // Do not prepend banned users as brand-new starter chats
      if (!meta && u.role === 'banned') continue

      conversations.push({
        userId: u.userId,
        name: u.name,
        campus: u.campus,
        campusShort: shortCampusName(u.campus),
        campusCode: getCampusCode(u.campus),
        profilePicture: u.profilePicture,
        lastMessage: meta?.lastMessage ?? null,
        lastMessageAt: meta?.lastMessageAt ?? null,
        lastMessageIsMine: meta?.lastMessageIsMine ?? false,
        unreadCount: meta?.unreadCount ?? 0,
      })
    }

    return {
      status: 'ok' as const,
      conversations,
    }
  })

const partnerInput = z.object({
  partnerId: z.number().int().positive(),
})

export const getChatThread = createServerFn({ method: 'GET' })
  .validator(partnerInput)
  .handler(async ({ data }) => {
    const guard = await requireVerifiedStudent()
    if (!guard.ok) {
      return { status: 'forbidden' as const, error: guard.error }
    }

    const me = guard.user
    if (data.partnerId === me.userId) {
      return {
        status: 'invalid' as const,
        error: 'You cannot start a conversation with yourself.',
      }
    }

    const db = await getDb()
    const partnerRows = await db
      .select({
        userId: schema.users.userId,
        name: schema.users.name,
        campus: schema.users.campus,
        profilePicture: schema.users.profilePicture,
      })
      .from(schema.users)
      .where(eq(schema.users.userId, data.partnerId))
      .limit(1)

    const partnerRow = partnerRows[0]
    if (!partnerRow) {
      return {
        status: 'not_found' as const,
        error: 'Student account not found.',
      }
    }

    const msgRows = await db
      .select({
        messageId: schema.messages.messageId,
        senderId: schema.messages.senderId,
        receiverId: schema.messages.receiverId,
        content: schema.messages.content,
        status: schema.messages.status,
        isRead: schema.messages.isRead,
        createdAt: schema.messages.createdAt,
      })
      .from(schema.messages)
      .where(
        or(
          and(
            eq(schema.messages.senderId, me.userId),
            eq(schema.messages.receiverId, data.partnerId),
          ),
          and(
            eq(schema.messages.senderId, data.partnerId),
            eq(schema.messages.receiverId, me.userId),
          ),
        ),
      )
      .orderBy(asc(schema.messages.createdAt), asc(schema.messages.messageId))

    const sharedOrders = await db
      .select({
        orderId: schema.orders.orderId,
        gigId: schema.gigs.gigId,
        gigTitle: schema.gigs.title,
        price: schema.gigs.price,
        status: schema.orders.status,
        buyerId: schema.orders.buyerId,
        sellerId: schema.gigs.sellerId,
        createdAt: schema.orders.createdAt,
      })
      .from(schema.orders)
      .innerJoin(schema.gigs, eq(schema.orders.gigId, schema.gigs.gigId))
      .where(
        and(
          inArray(schema.orders.status, ['pending', 'paid', 'delivered']),
          or(
            and(
              eq(schema.orders.buyerId, me.userId),
              eq(schema.gigs.sellerId, data.partnerId),
            ),
            and(
              eq(schema.orders.buyerId, data.partnerId),
              eq(schema.gigs.sellerId, me.userId),
            ),
          ),
        ),
      )
      .orderBy(desc(schema.orders.createdAt), desc(schema.orders.orderId))

    const topOrder = sharedOrders[0]
    const activeOrder: ChatActiveOrder | null = topOrder
      ? {
          orderId: topOrder.orderId,
          gigId: topOrder.gigId,
          gigTitle: topOrder.gigTitle,
          price: Number(topOrder.price),
          status: topOrder.status as 'pending' | 'paid' | 'delivered',
          myRole: topOrder.buyerId === me.userId ? 'buyer' : 'seller',
          totalActiveCount: sharedOrders.length,
        }
      : null

    const partner: ChatPartnerInfo = {
      userId: partnerRow.userId,
      name: partnerRow.name,
      campus: partnerRow.campus,
      campusShort: shortCampusName(partnerRow.campus),
      campusCode: getCampusCode(partnerRow.campus),
      profilePicture: partnerRow.profilePicture,
    }

    const typingRows = await db
      .select({ updatedAt: schema.typingStatus.updatedAt })
      .from(schema.typingStatus)
      .where(
        and(
          eq(schema.typingStatus.userId, data.partnerId),
          eq(schema.typingStatus.partnerId, me.userId),
        ),
      )
      .limit(1)

    const typingRow = typingRows[0]
    const partnerIsTyping = Boolean(
      typingRow &&
        Date.now() - typingRow.updatedAt.getTime() <= TYPING_WINDOW_MS,
    )

    const messages: ChatMessage[] = msgRows.map((m) => ({
      messageId: m.messageId,
      senderId: m.senderId,
      receiverId: m.receiverId,
      content: m.content,
      status: m.status,
      isRead: m.isRead,
      isMine: m.senderId === me.userId,
      createdAt: m.createdAt.toISOString(),
    }))

    return {
      status: 'ok' as const,
      partner,
      messages,
      activeOrder,
      partnerIsTyping,
    }
  })

const sendMessageInput = z.object({
  receiverId: z.number().int().positive(),
  content: z.string().trim().min(1).max(2000),
})

export const sendChatMessage = createServerFn({ method: 'POST' })
  .validator(sendMessageInput)
  .handler(async ({ data }) => {
    const guard = await requireVerifiedStudent()
    if (!guard.ok) {
      return { ok: false as const, error: guard.error }
    }

    const me = guard.user
    const rate = checkRateLimit(`chat:${me.userId}`, {
      limit: 30,
      windowMs: 60_000,
    })
    if (!rate.allowed) {
      return {
        ok: false as const,
        error: `Slow down — too many messages sent. Try again in ${rate.retryAfterSec}s.`,
      }
    }

    if (data.receiverId === me.userId) {
      return { ok: false as const, error: 'You cannot message yourself.' }
    }

    const db = await getDb()
    const target = await db
      .select({ userId: schema.users.userId, role: schema.users.role })
      .from(schema.users)
      .where(eq(schema.users.userId, data.receiverId))
      .limit(1)

    if (!target[0]) {
      return { ok: false as const, error: 'Recipient account not found.' }
    }
    if (target[0].role === 'banned') {
      return {
        ok: false as const,
        error: 'This account is currently restricted and cannot receive messages.',
      }
    }

    const inserted = await db
      .insert(schema.messages)
      .values({
        senderId: me.userId,
        receiverId: data.receiverId,
        content: data.content,
        status: 'sent',
        isRead: false,
      })
      .returning()

    await db
      .delete(schema.typingStatus)
      .where(
        and(
          eq(schema.typingStatus.userId, me.userId),
          eq(schema.typingStatus.partnerId, data.receiverId),
        ),
      )

    const row = inserted[0]
    const message: ChatMessage = {
      messageId: row.messageId,
      senderId: row.senderId,
      receiverId: row.receiverId,
      content: row.content,
      status: row.status,
      isRead: row.isRead,
      isMine: true,
      createdAt: row.createdAt.toISOString(),
    }

    return { ok: true as const, message }
  })

export const markThreadRead = createServerFn({ method: 'POST' })
  .validator(partnerInput)
  .handler(async ({ data }) => {
    const guard = await requireVerifiedStudent()
    if (!guard.ok) {
      return { ok: false as const }
    }

    const db = await getDb()
    await db
      .update(schema.messages)
      .set({ isRead: true, status: 'delivered' })
      .where(
        and(
          eq(schema.messages.senderId, data.partnerId),
          eq(schema.messages.receiverId, guard.user.userId),
          eq(schema.messages.isRead, false),
        ),
      )

    return { ok: true as const }
  })

const typingInput = z.object({
  partnerId: z.number().int().positive(),
  isTyping: z.boolean(),
})

export const setTypingStatus = createServerFn({ method: 'POST' })
  .validator(typingInput)
  .handler(async ({ data }) => {
    const guard = await requireVerifiedStudent()
    if (!guard.ok) {
      return { ok: false as const }
    }

    const me = guard.user
    if (data.partnerId === me.userId) {
      return { ok: false as const }
    }

    const db = await getDb()
    if (data.isTyping) {
      const now = new Date()
      await db
        .insert(schema.typingStatus)
        .values({
          userId: me.userId,
          partnerId: data.partnerId,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [schema.typingStatus.userId, schema.typingStatus.partnerId],
          set: { updatedAt: now },
        })
    } else {
      await db
        .delete(schema.typingStatus)
        .where(
          and(
            eq(schema.typingStatus.userId, me.userId),
            eq(schema.typingStatus.partnerId, data.partnerId),
          ),
        )
    }

    return { ok: true as const }
  })

const submitReportInput = z.object({
  reportedId: z.number().int().positive(),
  reason: z.enum(REPORT_REASON_VALUES),
  details: z.string().trim().min(10).max(1000),
})

export const submitUserReport = createServerFn({ method: 'POST' })
  .validator(submitReportInput)
  .handler(async ({ data }) => {
    const guard = await requireVerifiedStudent()
    if (!guard.ok) {
      return { ok: false as const, error: guard.error }
    }

    const me = guard.user
    const rate = checkRateLimit(`report:${me.userId}`, {
      limit: 5,
      windowMs: 600_000,
    })
    if (!rate.allowed) {
      return {
        ok: false as const,
        error: `Too many report submissions. Try again in ${rate.retryAfterSec}s.`,
      }
    }

    if (data.reportedId === me.userId) {
      return { ok: false as const, error: 'You cannot report your own account.' }
    }

    const db = await getDb()
    const target = await db
      .select({ userId: schema.users.userId })
      .from(schema.users)
      .where(eq(schema.users.userId, data.reportedId))
      .limit(1)

    if (!target[0]) {
      return { ok: false as const, error: 'Reported account not found.' }
    }

    const existingPending = await db
      .select({ reportId: schema.reports.reportId })
      .from(schema.reports)
      .where(
        and(
          eq(schema.reports.reporterId, me.userId),
          eq(schema.reports.reportedId, data.reportedId),
          eq(schema.reports.status, 'pending'),
        ),
      )
      .limit(1)

    if (existingPending[0]) {
      return {
        ok: false as const,
        error:
          'You already have a pending report for this user. Our moderators will review it.',
      }
    }

    await db.insert(schema.reports).values({
      reporterId: me.userId,
      reportedId: data.reportedId,
      reason: data.reason,
      details: data.details,
      status: 'pending',
    })

    await notifyVerifiedAdmins({
      type: 'report_submitted',
      title: 'New infraction report',
      body: `${me.name} submitted a ${data.reason.replace(/_/g, ' ')} report.`,
      href: '/admin?tab=reports',
    })

    return { ok: true as const }
  })
