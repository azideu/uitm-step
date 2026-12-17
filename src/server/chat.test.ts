import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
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
  getChatThread,
  getUnreadMessageCount,
  listConversations,
  markThreadRead,
  sendChatMessage,
  setTypingStatus,
  submitUserReport,
} from './chat'

describe('server/chat', () => {
  let alice: AuthUser
  let bob: AuthUser
  let bannedUserId: number

  beforeAll(async () => {
    testDbHandle = await createInMemoryTestDb({ seed: false })
    const db = testDbHandle.db

    const [uAlice, uBob, uBanned] = await db
      .insert(schema.users)
      .values([
        {
          studentId: '2024500001',
          name: 'Alice UiTM',
          email: '2024500001@student.uitm.edu.my',
          password: 'hash',
          campus: 'UiTM Kampus Shah Alam',
          role: 'student',
          isVerified: true,
        },
        {
          studentId: '2024500002',
          name: 'Bob UiTM',
          email: '2024500002@student.uitm.edu.my',
          password: 'hash',
          campus: 'UiTM Kampus Shah Alam',
          role: 'student',
          isVerified: true,
        },
        {
          studentId: '2024500003',
          name: 'Banned Account',
          email: '2024500003@student.uitm.edu.my',
          password: 'hash',
          campus: 'UiTM Kampus Arau',
          role: 'banned',
          isVerified: true,
        },
      ])
      .returning()

    alice = {
      userId: uAlice.userId,
      studentId: uAlice.studentId,
      name: uAlice.name,
      email: uAlice.email,
      campus: uAlice.campus,
      role: 'student',
      isVerified: true,
      profilePicture: null,
      bio: null,
    }
    bob = {
      userId: uBob.userId,
      studentId: uBob.studentId,
      name: uBob.name,
      email: uBob.email,
      campus: uBob.campus,
      role: 'student',
      isVerified: true,
      profilePicture: null,
      bio: null,
    }
    bannedUserId = uBanned.userId

    const [gig] = await db
      .insert(schema.gigs)
      .values({
        sellerId: bob.userId,
        title: 'UI Wireframe Review',
        description: 'Detailed Figma critique with action items.',
        price: '20.00',
        category: 'Creative',
        status: 'active',
      })
      .returning()

    await db.insert(schema.orders).values({
      gigId: gig.gigId,
      buyerId: alice.userId,
      status: 'paid',
    })
  })

  afterAll(async () => {
    await testDbHandle.close()
  })

  it('supports starter contacts, sending messages, unread counts, read receipts, and active-order context', async () => {
    mockCurrentUser = alice

    // Starter contact appears when ensurePartnerId is passed
    const initialList = await listConversations({
      data: { ensurePartnerId: bob.userId },
    })
    expect(initialList.status).toBe('ok')
    if (initialList.status === 'ok') {
      expect(initialList.conversations).toHaveLength(1)
      expect(initialList.conversations[0]?.userId).toBe(bob.userId)
      expect(initialList.conversations[0]?.lastMessage).toBeNull()
    }

    // Self-chat and messaging banned users are rejected
    const selfChat = await sendChatMessage({
      data: { receiverId: alice.userId, content: 'Talking to myself' },
    })
    expect(selfChat.ok).toBe(false)

    const bannedChat = await sendChatMessage({
      data: { receiverId: bannedUserId, content: 'Hello?' },
    })
    expect(bannedChat.ok).toBe(false)

    // Alice sends message to Bob
    const sent = await sendChatMessage({
      data: { receiverId: bob.userId, content: 'Hi Bob, ready for handover!' },
    })
    expect(sent.ok).toBe(true)

    // Bob sees 1 unread message and activeOrder as seller
    mockCurrentUser = bob
    expect((await getUnreadMessageCount()).count).toBe(1)

    const bobThread = await getChatThread({ data: { partnerId: alice.userId } })
    expect(bobThread.status).toBe('ok')
    if (bobThread.status === 'ok') {
      expect(bobThread.messages).toHaveLength(1)
      expect(bobThread.messages[0]?.isMine).toBe(false)
      expect(bobThread.activeOrder?.myRole).toBe('seller')
      expect(bobThread.activeOrder?.status).toBe('paid')
    }

    // Bob marks thread read -> unread drops to 0
    await markThreadRead({ data: { partnerId: alice.userId } })
    expect((await getUnreadMessageCount()).count).toBe(0)

    // Alice sees read receipt on her sent message
    mockCurrentUser = alice
    const aliceThread = await getChatThread({ data: { partnerId: bob.userId } })
    expect(aliceThread.status).toBe('ok')
    if (aliceThread.status === 'ok') {
      expect(aliceThread.messages[0]?.isRead).toBe(true)
      expect(aliceThread.activeOrder?.myRole).toBe('buyer')
    }
  })

  it('persists user reports and prevents self-reporting or duplicate pending reports', async () => {
    mockCurrentUser = alice

    const selfRep = await submitUserReport({
      data: {
        reportedId: alice.userId,
        reason: 'other',
        details: 'Cannot report myself in this test.',
      },
    })
    expect(selfRep.ok).toBe(false)

    const first = await submitUserReport({
      data: {
        reportedId: bob.userId,
        reason: 'scam',
        details: 'Asked to pay outside UiTM STEP platform.',
      },
    })
    expect(first.ok).toBe(true)

    const duplicate = await submitUserReport({
      data: {
        reportedId: bob.userId,
        reason: 'scam',
        details: 'Submitting a duplicate pending report.',
      },
    })
    expect(duplicate.ok).toBe(false)
  })

  it('tracks typing status per conversation and clears it on send or stop', async () => {
    mockCurrentUser = alice
    const startTyping = await setTypingStatus({
      data: { partnerId: bob.userId, isTyping: true },
    })
    expect(startTyping.ok).toBe(true)

    mockCurrentUser = bob
    const whileTyping = await getChatThread({ data: { partnerId: alice.userId } })
    expect(whileTyping.status).toBe('ok')
    if (whileTyping.status === 'ok') {
      expect(whileTyping.partnerIsTyping).toBe(true)
    }

    // Sending a message clears sender typing indicator automatically
    mockCurrentUser = alice
    await sendChatMessage({
      data: { receiverId: bob.userId, content: 'Sent while typing!' },
    })

    mockCurrentUser = bob
    const afterSend = await getChatThread({ data: { partnerId: alice.userId } })
    expect(afterSend.status).toBe('ok')
    if (afterSend.status === 'ok') {
      expect(afterSend.partnerIsTyping).toBe(false)
    }

    // Explicit stop clears typing indicator
    await setTypingStatus({ data: { partnerId: alice.userId, isTyping: true } })
    await setTypingStatus({ data: { partnerId: alice.userId, isTyping: false } })
    mockCurrentUser = alice
    const afterStop = await getChatThread({ data: { partnerId: bob.userId } })
    expect(afterStop.status).toBe('ok')
    if (afterStop.status === 'ok') {
      expect(afterStop.partnerIsTyping).toBe(false)
    }
  })
})
