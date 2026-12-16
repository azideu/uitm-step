import bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import * as schema from '../db/schema'
import {
  createCookieJar,
  createInMemoryTestDb,
  mockCreateServerFn,
} from '../test/testServerEnv'

const cookieJar = createCookieJar()
let testDbHandle: Awaited<ReturnType<typeof createInMemoryTestDb>>

vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => mockCreateServerFn(),
}))

vi.mock('@tanstack/react-start/server', () => ({
  getCookie: (name: string) => cookieJar.getCookie(name),
  setCookie: (name: string, value: string) => cookieJar.setCookie(name, value),
  deleteCookie: (name: string) => cookieJar.deleteCookie(name),
}))

vi.mock('../db', () => ({
  getDb: async () => testDbHandle.db,
  schema,
}))

import {
  getAdminDashboardData,
  overrideAdminOrderStatus,
  resolveAdminAppeal,
  resolveAdminReport,
  updateAdminUser,
} from './admin'
import { loginStudent } from './auth'

describe('server/admin', () => {
  let admin1Id: number
  let admin2Id: number
  let studentBuyerId: number
  let studentSellerId: number
  let gigId: number
  let orderId: number
  let reportId: number
  let appealId: number

  beforeAll(async () => {
    testDbHandle = await createInMemoryTestDb({ seed: false })
    const pw = await bcrypt.hash('password', 10)

    const insertedUsers = await testDbHandle.db
      .insert(schema.users)
      .values([
        {
          studentId: '2024000001',
          name: 'Admin One',
          email: '2024000001@student.uitm.edu.my',
          password: pw,
          campus: 'Kuala Terengganu',
          role: 'admin',
          isVerified: true,
        },
        {
          studentId: '2024000002',
          name: 'Admin Two',
          email: '2024000002@student.uitm.edu.my',
          password: pw,
          campus: 'Kuala Terengganu',
          role: 'admin',
          isVerified: true,
        },
        {
          studentId: '2024000011',
          name: 'Buyer Student',
          email: '2024000011@student.uitm.edu.my',
          password: pw,
          campus: 'Shah Alam',
          role: 'student',
          isVerified: true,
        },
        {
          studentId: '2024000012',
          name: 'Seller Student',
          email: '2024000012@student.uitm.edu.my',
          password: pw,
          campus: 'Puncak Alam',
          role: 'student',
          isVerified: true,
        },
      ])
      .returning({ userId: schema.users.userId })

    admin1Id = insertedUsers[0].userId
    admin2Id = insertedUsers[1].userId
    studentBuyerId = insertedUsers[2].userId
    studentSellerId = insertedUsers[3].userId

    const [gig] = await testDbHandle.db
      .insert(schema.gigs)
      .values({
        sellerId: studentSellerId,
        title: 'Python Data Script',
        description: 'Clean Python automation script for coursework.',
        price: '45.00',
        category: 'Programming',
        status: 'active',
      })
      .returning({ gigId: schema.gigs.gigId })
    gigId = gig.gigId

    const [order] = await testDbHandle.db
      .insert(schema.orders)
      .values({
        buyerId: studentBuyerId,
        gigId,
        status: 'paid',
      })
      .returning({ orderId: schema.orders.orderId })
    orderId = order.orderId

    await testDbHandle.db.insert(schema.transactions).values({
      orderId,
      referenceNumber: 'STEP-TXN-TEST01',
      bankName: 'Maybank2u',
      amount: '45.00',
      status: 'success',
    })

    const [report] = await testDbHandle.db
      .insert(schema.reports)
      .values({
        reporterId: studentBuyerId,
        reportedId: studentSellerId,
        reason: 'non_delivery',
        details: 'Seller did not reply after payment.',
        status: 'pending',
      })
      .returning({ reportId: schema.reports.reportId })
    reportId = report.reportId

    const [appeal] = await testDbHandle.db
      .insert(schema.banAppeals)
      .values({
        userId: studentBuyerId,
        content: 'False positive on my account.',
        status: 'pending',
      })
      .returning({ appealId: schema.banAppeals.appealId })
    appealId = appeal.appealId

    await testDbHandle.db.insert(schema.feedback).values({
      name: 'Buyer Student',
      email: '2024000011@student.uitm.edu.my',
      campus: 'Shah Alam',
      nature: 'Suggestion',
      message: 'Great moderation tools!',
    })
  })

  afterAll(async () => {
    await testDbHandle.close()
  })

  beforeEach(() => {
    cookieJar.clear()
  })

  async function signInAdmin1() {
    await loginStudent({
      data: {
        email: '2024000001@student.uitm.edu.my',
        password: 'password',
      },
    })
  }

  it('denies unauthenticated and student access to admin dashboard and mutations', async () => {
    const anon = await getAdminDashboardData()
    expect(anon).toEqual({ status: 'unauthenticated' })

    const anonReport = await resolveAdminReport({
      data: { reportId, action: 'reviewed' },
    })
    expect(anonReport.ok).toBe(false)

    await loginStudent({
      data: {
        email: '2024000011@student.uitm.edu.my',
        password: 'password',
      },
    })

    const studentView = await getAdminDashboardData()
    expect(studentView.status).toBe('forbidden')

    const studentAction = await overrideAdminOrderStatus({
      data: { orderId, status: 'complete' },
    })
    expect(studentAction.ok).toBe(false)
  })

  it('loads aggregated moderation data and resolves reports (banning user + deactivating gigs)', async () => {
    await signInAdmin1()

    const res = await getAdminDashboardData()
    expect(res.status).toBe('ok')
    if (res.status !== 'ok') return

    expect(res.currentAdminId).toBe(admin1Id)
    expect(res.data.counts.pendingReports).toBe(1)
    expect(res.data.counts.pendingAppeals).toBe(1)
    expect(res.data.counts.ordersByStatus.paid).toBe(1)
    expect(res.data.orders[0].transactionReference).toBe('STEP-TXN-TEST01')
    expect(res.data.feedbacks).toHaveLength(1)

    // First mark reviewed with note
    const reviewed = await resolveAdminReport({
      data: {
        reportId,
        action: 'reviewed',
        adminNote: 'Contacted seller for clarification.',
      },
    })
    expect(reviewed.ok).toBe(true)

    // Then ban reported seller via report
    const banned = await resolveAdminReport({
      data: {
        reportId,
        action: 'banned',
        adminNote: 'Repeated non-delivery confirmed.',
      },
    })
    expect(banned.ok).toBe(true)

    const [sellerAfter] = await testDbHandle.db
      .select({ role: schema.users.role })
      .from(schema.users)
      .where(eq(schema.users.userId, studentSellerId))
    expect(sellerAfter.role).toBe('banned')

    const [gigAfter] = await testDbHandle.db
      .select({ status: schema.gigs.status })
      .from(schema.gigs)
      .where(eq(schema.gigs.gigId, gigId))
    expect(gigAfter.status).toBe('inactive')

    // Report targeting an admin cannot ban the admin
    const [adminReport] = await testDbHandle.db
      .insert(schema.reports)
      .values({
        reporterId: studentBuyerId,
        reportedId: admin2Id,
        reason: 'other',
        details: 'Test report against admin.',
        status: 'pending',
      })
      .returning({ reportId: schema.reports.reportId })

    const banAdminRes = await resolveAdminReport({
      data: { reportId: adminReport.reportId, action: 'banned' },
    })
    expect(banAdminRes.ok).toBe(false)
    if (!banAdminRes.ok) expect(banAdminRes.error).toMatch(/administrator/i)
  })

  it('processes appeals (approve reinstates student, reject keeps banned) and blocks double processing', async () => {
    await signInAdmin1()

    // Ensure seller is banned and create a fresh appeal for seller
    const [sellerAppeal] = await testDbHandle.db
      .insert(schema.banAppeals)
      .values({
        userId: studentSellerId,
        content: 'Delivered work late due to exam week.',
        status: 'pending',
      })
      .returning({ appealId: schema.banAppeals.appealId })

    const approveRes = await resolveAdminAppeal({
      data: {
        appealId: sellerAppeal.appealId,
        action: 'approve',
        adminNote: 'Buyer confirmed final delivery.',
      },
    })
    expect(approveRes.ok).toBe(true)

    const [sellerAfterApprove] = await testDbHandle.db
      .select({ role: schema.users.role })
      .from(schema.users)
      .where(eq(schema.users.userId, studentSellerId))
    expect(sellerAfterApprove.role).toBe('student')

    // Re-processing the same appeal fails
    const doubleProcess = await resolveAdminAppeal({
      data: { appealId: sellerAppeal.appealId, action: 'reject' },
    })
    expect(doubleProcess.ok).toBe(false)
    if (!doubleProcess.ok) expect(doubleProcess.error).toMatch(/already been processed/i)

    // Reject the pending buyer appeal while buyer is banned
    await testDbHandle.db
      .update(schema.users)
      .set({ role: 'banned' })
      .where(eq(schema.users.userId, studentBuyerId))

    const rejectRes = await resolveAdminAppeal({
      data: {
        appealId,
        action: 'reject',
        adminNote: 'Insufficient evidence.',
      },
    })
    expect(rejectRes.ok).toBe(true)

    const [buyerAfterReject] = await testDbHandle.db
      .select({ role: schema.users.role })
      .from(schema.users)
      .where(eq(schema.users.userId, studentBuyerId))
    expect(buyerAfterReject.role).toBe('banned')
  })

  it('overrides order status and enforces user management protections', async () => {
    await signInAdmin1()

    const overrideRes = await overrideAdminOrderStatus({
      data: { orderId, status: 'cancelled' },
    })
    expect(overrideRes.ok).toBe(true)

    const [orderAfter] = await testDbHandle.db
      .select({ status: schema.orders.status })
      .from(schema.orders)
      .where(eq(schema.orders.orderId, orderId))
    expect(orderAfter.status).toBe('cancelled')

    // Cannot modify self or other admins
    const selfEdit = await updateAdminUser({
      data: { targetUserId: admin1Id, action: 'unverify' },
    })
    expect(selfEdit.ok).toBe(false)

    const otherAdminEdit = await updateAdminUser({
      data: { targetUserId: admin2Id, action: 'ban' },
    })
    expect(otherAdminEdit.ok).toBe(false)

    // Verify / Unverify / Ban / Unban student
    const unverify = await updateAdminUser({
      data: { targetUserId: studentSellerId, action: 'unverify' },
    })
    expect(unverify.ok).toBe(true)

    const verify = await updateAdminUser({
      data: { targetUserId: studentSellerId, action: 'verify' },
    })
    expect(verify.ok).toBe(true)

    // Reactivate gig first, then ban via user management and check gig deactivated
    await testDbHandle.db
      .update(schema.gigs)
      .set({ status: 'active' })
      .where(eq(schema.gigs.gigId, gigId))

    const banUser = await updateAdminUser({
      data: { targetUserId: studentSellerId, action: 'ban' },
    })
    expect(banUser.ok).toBe(true)

    const [gigAfterBan] = await testDbHandle.db
      .select({ status: schema.gigs.status })
      .from(schema.gigs)
      .where(eq(schema.gigs.gigId, gigId))
    expect(gigAfterBan.status).toBe('inactive')

    const unbanUser = await updateAdminUser({
      data: { targetUserId: studentSellerId, action: 'unban' },
    })
    expect(unbanUser.ok).toBe(true)

    const [sellerReinstated] = await testDbHandle.db
      .select({ role: schema.users.role })
      .from(schema.users)
      .where(eq(schema.users.userId, studentSellerId))
    expect(sellerReinstated.role).toBe('student')
  })
})
