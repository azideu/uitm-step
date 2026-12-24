import { createServerFn } from '@tanstack/react-start'
import { desc, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { getDb, schema } from '../db'
import { shortCampusName } from '../lib/uitm'
import { getCurrentUser } from './auth'
import { requireAdmin } from './guard'
import { createNotification } from './notify'

export type OrderStatus =
  | 'pending'
  | 'paid'
  | 'delivered'
  | 'complete'
  | 'cancelled'

export type ReportReason =
  | 'scam'
  | 'fake_payment_proof'
  | 'non_delivery'
  | 'harassment'
  | 'inappropriate_content'
  | 'other'

export type ReportStatus = 'pending' | 'reviewed' | 'dismissed' | 'banned'
export type AppealStatus = 'pending' | 'approved' | 'rejected'
export type UserRole = 'student' | 'admin' | 'banned'

export interface AdminOrderRow {
  orderId: number
  gigId: number
  gigTitle: string
  price: number
  buyerId: number
  buyerName: string
  buyerEmail: string
  buyerCampusShort: string
  sellerId: number
  sellerName: string
  sellerEmail: string
  sellerCampusShort: string
  status: OrderStatus
  paymentProofPath: string | null
  transactionReference: string | null
  transactionBankName: string | null
  transactionAmount: number | null
  transactionStatus: 'success' | 'failed' | 'pending' | null
  createdAt: string
}

export interface AdminUserRow {
  userId: number
  studentId: string
  name: string
  email: string
  campus: string
  campusShort: string
  role: UserRole
  isVerified: boolean
  activeGigCount: number
  reportCount: number
  createdAt: string
}

export interface AdminReportRow {
  reportId: number
  reporterId: number
  reporterName: string
  reporterEmail: string
  reporterCampusShort: string
  reportedId: number
  reportedName: string
  reportedEmail: string
  reportedCampusShort: string
  reportedRole: UserRole
  reason: ReportReason
  details: string | null
  status: ReportStatus
  adminNote: string | null
  createdAt: string
}

export interface AdminAppealRow {
  appealId: number
  userId: number
  userName: string
  userEmail: string
  studentId: string
  campusShort: string
  userRole: UserRole
  content: string
  status: AppealStatus
  adminNote: string | null
  createdAt: string
}

export interface AdminFeedbackRow {
  id: number
  name: string | null
  email: string | null
  phone: string | null
  campus: string | null
  nature: string | null
  message: string | null
  createdAt: string
}

export interface AdminDashboardData {
  counts: {
    pendingReports: number
    pendingAppeals: number
    totalUsers: number
    bannedUsers: number
    totalFeedback: number
    ordersByStatus: Record<OrderStatus, number>
  }
  reports: AdminReportRow[]
  appeals: AdminAppealRow[]
  orders: AdminOrderRow[]
  users: AdminUserRow[]
  feedbacks: AdminFeedbackRow[]
}

export type AdminDashboardResponse =
  | { status: 'unauthenticated' }
  | { status: 'forbidden'; error: string }
  | { status: 'ok'; data: AdminDashboardData; currentAdminId: number }

export const getAdminDashboardData = createServerFn({ method: 'GET' }).handler(
  async (): Promise<AdminDashboardResponse> => {
    const user = await getCurrentUser()
    if (!user) {
      return { status: 'unauthenticated' }
    }
    if (user.role !== 'admin' || !user.isVerified) {
      return {
        status: 'forbidden',
        error: 'Administrator access is required to view moderation tools.',
      }
    }

    const db = await getDb()

    const [
      userRows,
      activeGigRows,
      reportCountRows,
      reportRows,
      appealRows,
      orderRows,
      txnRows,
      feedbackRows,
    ] = await Promise.all([
      db
        .select({
          userId: schema.users.userId,
          studentId: schema.users.studentId,
          name: schema.users.name,
          email: schema.users.email,
          campus: schema.users.campus,
          role: schema.users.role,
          isVerified: schema.users.isVerified,
          createdAt: schema.users.createdAt,
        })
        .from(schema.users)
        .orderBy(desc(schema.users.createdAt), desc(schema.users.userId)),

      db
        .select({
          sellerId: schema.gigs.sellerId,
          count: sql<number>`count(*)::int`,
        })
        .from(schema.gigs)
        .where(eq(schema.gigs.status, 'active'))
        .groupBy(schema.gigs.sellerId),

      db
        .select({
          reportedId: schema.reports.reportedId,
          count: sql<number>`count(*)::int`,
        })
        .from(schema.reports)
        .groupBy(schema.reports.reportedId),

      db
        .select({
          reportId: schema.reports.reportId,
          reporterId: schema.reports.reporterId,
          reportedId: schema.reports.reportedId,
          reason: schema.reports.reason,
          details: schema.reports.details,
          status: schema.reports.status,
          adminNote: schema.reports.adminNote,
          createdAt: schema.reports.createdAt,
        })
        .from(schema.reports)
        .orderBy(desc(schema.reports.createdAt), desc(schema.reports.reportId)),

      db
        .select({
          appealId: schema.banAppeals.appealId,
          userId: schema.banAppeals.userId,
          content: schema.banAppeals.content,
          status: schema.banAppeals.status,
          adminNote: schema.banAppeals.adminNote,
          createdAt: schema.banAppeals.createdAt,
        })
        .from(schema.banAppeals)
        .orderBy(
          desc(schema.banAppeals.createdAt),
          desc(schema.banAppeals.appealId),
        ),

      db
        .select({
          orderId: schema.orders.orderId,
          buyerId: schema.orders.buyerId,
          gigId: schema.orders.gigId,
          status: schema.orders.status,
          paymentProofPath: schema.orders.paymentProofPath,
          createdAt: schema.orders.createdAt,
          gigTitle: schema.gigs.title,
          unitPrice: schema.orders.unitPrice,
          gigPrice: schema.gigs.price,
          sellerId: schema.gigs.sellerId,
        })
        .from(schema.orders)
        .innerJoin(schema.gigs, eq(schema.orders.gigId, schema.gigs.gigId))
        .orderBy(desc(schema.orders.createdAt), desc(schema.orders.orderId)),

      db
        .select({
          orderId: schema.transactions.orderId,
          referenceNumber: schema.transactions.referenceNumber,
          bankName: schema.transactions.bankName,
          amount: schema.transactions.amount,
          status: schema.transactions.status,
          createdAt: schema.transactions.createdAt,
        })
        .from(schema.transactions)
        .orderBy(
          desc(schema.transactions.createdAt),
          desc(schema.transactions.transactionId),
        ),

      db
        .select({
          id: schema.feedback.id,
          name: schema.feedback.name,
          email: schema.feedback.email,
          phone: schema.feedback.phone,
          campus: schema.feedback.campus,
          nature: schema.feedback.nature,
          message: schema.feedback.message,
          createdAt: schema.feedback.createdAt,
        })
        .from(schema.feedback)
        .orderBy(desc(schema.feedback.createdAt), desc(schema.feedback.id)),
    ])

    const activeGigMap = new Map<number, number>(
      activeGigRows.map((r) => [r.sellerId, Number(r.count)]),
    )
    const reportCountMap = new Map<number, number>(
      reportCountRows.map((r) => [r.reportedId, Number(r.count)]),
    )

    const userMap = new Map(userRows.map((u) => [u.userId, u]))

    const latestTxnByOrder = new Map<number, (typeof txnRows)[number]>()
    for (const txn of txnRows) {
      if (!latestTxnByOrder.has(txn.orderId)) {
        latestTxnByOrder.set(txn.orderId, txn)
      }
    }

    const usersList: AdminUserRow[] = userRows.map((u) => ({
      userId: u.userId,
      studentId: u.studentId,
      name: u.name,
      email: u.email,
      campus: u.campus,
      campusShort: shortCampusName(u.campus),
      role: u.role,
      isVerified: u.isVerified,
      activeGigCount: activeGigMap.get(u.userId) ?? 0,
      reportCount: reportCountMap.get(u.userId) ?? 0,
      createdAt: u.createdAt.toISOString(),
    }))

    const reportsList: AdminReportRow[] = reportRows.map((r) => {
      const reporter = userMap.get(r.reporterId)
      const reported = userMap.get(r.reportedId)
      return {
        reportId: r.reportId,
        reporterId: r.reporterId,
        reporterName: reporter?.name ?? `User #${r.reporterId}`,
        reporterEmail: reporter?.email ?? '',
        reporterCampusShort: reporter ? shortCampusName(reporter.campus) : 'UiTM',
        reportedId: r.reportedId,
        reportedName: reported?.name ?? `User #${r.reportedId}`,
        reportedEmail: reported?.email ?? '',
        reportedCampusShort: reported ? shortCampusName(reported.campus) : 'UiTM',
        reportedRole: reported?.role ?? 'student',
        reason: r.reason,
        details: r.details,
        status: r.status,
        adminNote: r.adminNote,
        createdAt: r.createdAt.toISOString(),
      }
    })

    const appealsList: AdminAppealRow[] = appealRows.map((a) => {
      const appellant = userMap.get(a.userId)
      return {
        appealId: a.appealId,
        userId: a.userId,
        userName: appellant?.name ?? `User #${a.userId}`,
        userEmail: appellant?.email ?? '',
        studentId: appellant?.studentId ?? '',
        campusShort: appellant ? shortCampusName(appellant.campus) : 'UiTM',
        userRole: appellant?.role ?? 'banned',
        content: a.content,
        status: a.status,
        adminNote: a.adminNote,
        createdAt: a.createdAt.toISOString(),
      }
    })

    const ordersByStatus: Record<OrderStatus, number> = {
      pending: 0,
      paid: 0,
      delivered: 0,
      complete: 0,
      cancelled: 0,
    }

    const ordersList: AdminOrderRow[] = orderRows.map((o) => {
      ordersByStatus[o.status] += 1
      const buyer = userMap.get(o.buyerId)
      const seller = userMap.get(o.sellerId)
      const txn = latestTxnByOrder.get(o.orderId)
      return {
        orderId: o.orderId,
        gigId: o.gigId,
        gigTitle: o.gigTitle,
        price: Number.parseFloat(o.unitPrice ?? o.gigPrice),
        buyerId: o.buyerId,
        buyerName: buyer?.name ?? `User #${o.buyerId}`,
        buyerEmail: buyer?.email ?? '',
        buyerCampusShort: buyer ? shortCampusName(buyer.campus) : 'UiTM',
        sellerId: o.sellerId,
        sellerName: seller?.name ?? `User #${o.sellerId}`,
        sellerEmail: seller?.email ?? '',
        sellerCampusShort: seller ? shortCampusName(seller.campus) : 'UiTM',
        status: o.status,
        paymentProofPath: o.paymentProofPath,
        transactionReference: txn?.referenceNumber ?? null,
        transactionBankName: txn?.bankName ?? null,
        transactionAmount: txn ? Number.parseFloat(txn.amount) : null,
        transactionStatus: txn?.status ?? null,
        createdAt: o.createdAt.toISOString(),
      }
    })

    const feedbacksList: AdminFeedbackRow[] = feedbackRows.map((f) => ({
      id: f.id,
      name: f.name,
      email: f.email,
      phone: f.phone,
      campus: f.campus,
      nature: f.nature,
      message: f.message,
      createdAt: f.createdAt.toISOString(),
    }))

    return {
      status: 'ok',
      currentAdminId: user.userId,
      data: {
        counts: {
          pendingReports: reportsList.filter((r) => r.status === 'pending')
            .length,
          pendingAppeals: appealsList.filter((a) => a.status === 'pending')
            .length,
          totalUsers: usersList.length,
          bannedUsers: usersList.filter((u) => u.role === 'banned').length,
          totalFeedback: feedbacksList.length,
          ordersByStatus,
        },
        reports: reportsList,
        appeals: appealsList,
        orders: ordersList,
        users: usersList,
        feedbacks: feedbacksList,
      },
    }
  },
)

export const resolveAdminReport = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      reportId: z.number().int().positive(),
      action: z.enum(['reviewed', 'dismissed', 'banned']),
      adminNote: z.string().trim().max(500).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const guard = await requireAdmin()
    if (!guard.ok) {
      return { ok: false as const, error: guard.error }
    }

    const db = await getDb()
    const [report] = await db
      .select({
        reportId: schema.reports.reportId,
        reporterId: schema.reports.reporterId,
        reportedId: schema.reports.reportedId,
      })
      .from(schema.reports)
      .where(eq(schema.reports.reportId, data.reportId))
      .limit(1)

    if (!report) {
      return { ok: false as const, error: 'Report not found.' }
    }

    const noteValue = data.adminNote?.trim() ? data.adminNote.trim() : null

    if (data.action === 'banned') {
      const [reportedUser] = await db
        .select({
          userId: schema.users.userId,
          role: schema.users.role,
        })
        .from(schema.users)
        .where(eq(schema.users.userId, report.reportedId))
        .limit(1)

      if (!reportedUser) {
        return { ok: false as const, error: 'Reported user was not found.' }
      }
      if (reportedUser.userId === guard.user.userId) {
        return {
          ok: false as const,
          error: 'You cannot ban your own administrator account.',
        }
      }
      if (reportedUser.role === 'admin') {
        return {
          ok: false as const,
          error: 'You cannot ban an administrator account.',
        }
      }

      await db.transaction(async (tx) => {
        await tx
          .update(schema.reports)
          .set({ status: 'banned', adminNote: noteValue })
          .where(eq(schema.reports.reportId, data.reportId))

        await tx
          .update(schema.users)
          .set({ role: 'banned' })
          .where(eq(schema.users.userId, report.reportedId))

        await tx
          .update(schema.gigs)
          .set({ status: 'inactive' })
          .where(eq(schema.gigs.sellerId, report.reportedId))
      })

      await createNotification({
        userId: report.reporterId,
        type: 'report_resolved',
        title: `Report #${data.reportId} updated`,
        body: 'Action was taken on your report and the reported account has been suspended.',
        href: '/profile',
      })

      return {
        ok: true as const,
        reportId: data.reportId,
        status: 'banned' as const,
      }
    }

    await db
      .update(schema.reports)
      .set({ status: data.action, adminNote: noteValue })
      .where(eq(schema.reports.reportId, data.reportId))

    await createNotification({
      userId: report.reporterId,
      type: 'report_resolved',
      title: `Report #${data.reportId} updated`,
      body:
        data.action === 'dismissed'
          ? 'Your submitted report was reviewed and dismissed by a moderator.'
          : 'Your submitted report has been marked as reviewed by a moderator.',
      href: '/profile',
    })

    return {
      ok: true as const,
      reportId: data.reportId,
      status: data.action,
    }
  })

export const resolveAdminAppeal = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      appealId: z.number().int().positive(),
      action: z.enum(['approve', 'reject']),
      adminNote: z.string().trim().max(500).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const guard = await requireAdmin()
    if (!guard.ok) {
      return { ok: false as const, error: guard.error }
    }

    const db = await getDb()
    const noteValue = data.adminNote?.trim() ? data.adminNote.trim() : null

    const outcome = await db.transaction(async (tx) => {
      const [appeal] = await tx
        .select({
          appealId: schema.banAppeals.appealId,
          userId: schema.banAppeals.userId,
          status: schema.banAppeals.status,
        })
        .from(schema.banAppeals)
        .where(eq(schema.banAppeals.appealId, data.appealId))
        .limit(1)

      if (!appeal) {
        return { ok: false as const, error: 'Appeal not found.' }
      }
      if (appeal.status !== 'pending') {
        return {
          ok: false as const,
          error: 'This appeal has already been processed.',
        }
      }

      if (data.action === 'approve') {
        await tx
          .update(schema.banAppeals)
          .set({ status: 'approved', adminNote: noteValue })
          .where(eq(schema.banAppeals.appealId, data.appealId))

        await tx
          .update(schema.users)
          .set({ role: 'student' })
          .where(eq(schema.users.userId, appeal.userId))

        return {
          ok: true as const,
          appealId: data.appealId,
          userId: appeal.userId,
          status: 'approved' as const,
        }
      }

      await tx
        .update(schema.banAppeals)
        .set({ status: 'rejected', adminNote: noteValue })
        .where(eq(schema.banAppeals.appealId, data.appealId))

      return {
        ok: true as const,
        appealId: data.appealId,
        userId: appeal.userId,
        status: 'rejected' as const,
      }
    })

    if (outcome.ok) {
      const [appellant] = await db
        .select({ name: schema.users.name, email: schema.users.email })
        .from(schema.users)
        .where(eq(schema.users.userId, outcome.userId))
        .limit(1)

      const approved = outcome.status === 'approved'
      const bodyBase = approved
        ? 'Your suspension appeal was approved and your student account has been reinstated.'
        : 'Your suspension appeal was rejected. This decision is final.'
      const body = noteValue ? `${bodyBase} Note: ${noteValue}` : bodyBase

      await createNotification({
        userId: outcome.userId,
        type: 'appeal_resolved',
        title: approved ? 'Ban appeal approved' : 'Ban appeal rejected',
        body,
        href: approved ? '/dashboard' : '/banned',
        email: appellant
          ? { to: appellant.email, name: appellant.name }
          : null,
      })

      return {
        ok: true as const,
        appealId: outcome.appealId,
        status: outcome.status,
      }
    }

    return outcome
  })

export const overrideAdminOrderStatus = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      orderId: z.number().int().positive(),
      status: z.enum(['pending', 'paid', 'delivered', 'complete', 'cancelled']),
    }),
  )
  .handler(async ({ data }) => {
    const guard = await requireAdmin()
    if (!guard.ok) {
      return { ok: false as const, error: guard.error }
    }

    const db = await getDb()
    const [existing] = await db
      .select({
        orderId: schema.orders.orderId,
        buyerId: schema.orders.buyerId,
        sellerId: schema.gigs.sellerId,
        gigTitle: schema.gigs.title,
      })
      .from(schema.orders)
      .innerJoin(schema.gigs, eq(schema.orders.gigId, schema.gigs.gigId))
      .where(eq(schema.orders.orderId, data.orderId))
      .limit(1)

    if (!existing) {
      return { ok: false as const, error: 'Order not found.' }
    }

    await db
      .update(schema.orders)
      .set({ status: data.status })
      .where(eq(schema.orders.orderId, data.orderId))

    await Promise.all([
      createNotification({
        userId: existing.buyerId,
        type: 'order_status_admin',
        title: `Order #${data.orderId} updated by moderator`,
        body: `Status for "${existing.gigTitle}" was updated to ${data.status}.`,
        href: '/dashboard?mode=buying',
      }),
      createNotification({
        userId: existing.sellerId,
        type: 'order_status_admin',
        title: `Order #${data.orderId} updated by moderator`,
        body: `Status for "${existing.gigTitle}" was updated to ${data.status}.`,
        href: '/dashboard?mode=selling',
      }),
    ])

    return {
      ok: true as const,
      orderId: data.orderId,
      status: data.status,
    }
  })

export const updateAdminUser = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      targetUserId: z.number().int().positive(),
      action: z.enum(['verify', 'unverify', 'ban', 'unban']),
    }),
  )
  .handler(async ({ data }) => {
    const guard = await requireAdmin()
    if (!guard.ok) {
      return { ok: false as const, error: guard.error }
    }

    if (data.targetUserId === guard.user.userId) {
      return {
        ok: false as const,
        error: 'You cannot change your own account status.',
      }
    }

    const db = await getDb()
    const [target] = await db
      .select({
        userId: schema.users.userId,
        role: schema.users.role,
      })
      .from(schema.users)
      .where(eq(schema.users.userId, data.targetUserId))
      .limit(1)

    if (!target) {
      return { ok: false as const, error: 'User not found.' }
    }
    if (target.role === 'admin') {
      return {
        ok: false as const,
        error: 'You cannot modify another administrator account.',
      }
    }

    if (data.action === 'verify') {
      await db
        .update(schema.users)
        .set({ isVerified: true })
        .where(eq(schema.users.userId, data.targetUserId))
      return {
        ok: true as const,
        targetUserId: data.targetUserId,
        action: data.action,
      }
    }

    if (data.action === 'unverify') {
      await db
        .update(schema.users)
        .set({ isVerified: false })
        .where(eq(schema.users.userId, data.targetUserId))
      return {
        ok: true as const,
        targetUserId: data.targetUserId,
        action: data.action,
      }
    }

    if (data.action === 'ban') {
      if (target.role !== 'student') {
        return {
          ok: false as const,
          error: 'Only student users can be banned.',
        }
      }

      await db.transaction(async (tx) => {
        await tx
          .update(schema.users)
          .set({ role: 'banned' })
          .where(eq(schema.users.userId, data.targetUserId))

        await tx
          .update(schema.gigs)
          .set({ status: 'inactive' })
          .where(eq(schema.gigs.sellerId, data.targetUserId))
      })

      return {
        ok: true as const,
        targetUserId: data.targetUserId,
        action: data.action,
      }
    }

    if (target.role !== 'banned') {
      return {
        ok: false as const,
        error: 'Only banned users can be reinstated to student status.',
      }
    }

    await db
      .update(schema.users)
      .set({ role: 'student' })
      .where(eq(schema.users.userId, data.targetUserId))

    return {
      ok: true as const,
      targetUserId: data.targetUserId,
      action: data.action,
    }
  })
