import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core'

export const userRoleEnum = pgEnum('user_role', ['student', 'admin', 'banned'])
export const gigStatusEnum = pgEnum('gig_status', ['active', 'inactive'])
export const orderStatusEnum = pgEnum('order_status', [
  'pending',
  'paid',
  'delivered',
  'complete',
  'cancelled',
])
export const transactionStatusEnum = pgEnum('transaction_status', [
  'success',
  'failed',
  'pending',
])
export const reportReasonEnum = pgEnum('report_reason', [
  'scam',
  'fake_payment_proof',
  'non_delivery',
  'harassment',
  'inappropriate_content',
  'other',
])
export const reportStatusEnum = pgEnum('report_status', [
  'pending',
  'reviewed',
  'dismissed',
  'banned',
])
export const appealStatusEnum = pgEnum('appeal_status', [
  'pending',
  'approved',
  'rejected',
])
export const messageStatusEnum = pgEnum('message_status', ['sent', 'delivered'])
export const notificationTypeEnum = pgEnum('notification_type', [
  'order_created',
  'order_paid',
  'order_delivered',
  'order_completed',
  'order_cancelled',
  'order_status_admin',
  'review_received',
  'report_submitted',
  'report_resolved',
  'appeal_submitted',
  'appeal_resolved',
  'feedback_submitted',
])

export const users = pgTable(
  'users',
  {
    userId: serial('user_id').primaryKey(),
    studentId: varchar('student_id', { length: 20 }).notNull().unique(),
    name: varchar('name', { length: 100 }).notNull(),
    email: varchar('email', { length: 100 }).notNull().unique(),
    password: varchar('password', { length: 255 }).notNull(),
    campus: varchar('campus', { length: 100 }).notNull(),
    role: userRoleEnum('role').notNull().default('student'),
    profilePicture: varchar('profile_picture', { length: 255 }),
    bio: text('bio'),
    isVerified: boolean('is_verified').notNull().default(false),
    otpCode: varchar('otp_code', { length: 64 }),
    otpExpiresAt: timestamp('otp_expires_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index('idx_users_campus_role').on(t.campus, t.role)],
)

export const gigs = pgTable(
  'gigs',
  {
    gigId: serial('gig_id').primaryKey(),
    sellerId: integer('seller_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description').notNull(),
    price: numeric('price', { precision: 10, scale: 2 }).notNull(),
    category: varchar('category', { length: 100 }).notNull(),
    status: gigStatusEnum('status').notNull().default('active'),
    imageUrl: varchar('image_url', { length: 255 }),
    youtubeUrl: varchar('youtube_url', { length: 255 }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index('idx_gigs_status_created').on(t.status, t.createdAt)],
)

export const tags = pgTable('tags', {
  tagId: serial('tag_id').primaryKey(),
  name: varchar('name', { length: 50 }).notNull().unique(),
})

export const gigTags = pgTable(
  'gig_tags',
  {
    gigId: integer('gig_id')
      .notNull()
      .references(() => gigs.gigId, { onDelete: 'cascade' }),
    tagId: integer('tag_id')
      .notNull()
      .references(() => tags.tagId, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.gigId, t.tagId] })],
)

export const orders = pgTable(
  'orders',
  {
    orderId: serial('order_id').primaryKey(),
    buyerId: integer('buyer_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    gigId: integer('gig_id')
      .notNull()
      .references(() => gigs.gigId, { onDelete: 'cascade' }),
    status: orderStatusEnum('status').notNull().default('pending'),
    unitPrice: numeric('unit_price', { precision: 10, scale: 2 }),
    paymentProofPath: varchar('payment_proof_path', { length: 255 }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index('idx_orders_buyer_status').on(t.buyerId, t.status)],
)

export const transactions = pgTable('transactions', {
  transactionId: serial('transaction_id').primaryKey(),
  orderId: integer('order_id')
    .notNull()
    .references(() => orders.orderId, { onDelete: 'cascade' }),
  referenceNumber: varchar('reference_number', { length: 50 })
    .notNull()
    .unique(),
  bankName: varchar('bank_name', { length: 100 }).notNull(),
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
  status: transactionStatusEnum('status').notNull().default('pending'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const reports = pgTable('reports', {
  reportId: serial('report_id').primaryKey(),
  reporterId: integer('reporter_id')
    .notNull()
    .references(() => users.userId, { onDelete: 'cascade' }),
  reportedId: integer('reported_id')
    .notNull()
    .references(() => users.userId, { onDelete: 'cascade' }),
  reason: reportReasonEnum('reason').notNull(),
  details: text('details'),
  status: reportStatusEnum('status').notNull().default('pending'),
  adminNote: text('admin_note'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const banAppeals = pgTable('ban_appeals', {
  appealId: serial('appeal_id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.userId, { onDelete: 'cascade' }),
  content: text('content').notNull(),
  status: appealStatusEnum('status').notNull().default('pending'),
  adminNote: text('admin_note'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const reviews = pgTable(
  'reviews',
  {
    reviewId: serial('review_id').primaryKey(),
    orderId: integer('order_id')
      .notNull()
      .references(() => orders.orderId, { onDelete: 'cascade' }),
    gigId: integer('gig_id')
      .notNull()
      .references(() => gigs.gigId, { onDelete: 'cascade' }),
    buyerId: integer('buyer_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    sellerId: integer('seller_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(),
    reviewText: text('review_text').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex('unique_order_review').on(t.orderId),
    check('rating_range_check', sql`${t.rating} BETWEEN 1 AND 5`),
  ],
)

export const messages = pgTable(
  'messages',
  {
    messageId: serial('message_id').primaryKey(),
    senderId: integer('sender_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    receiverId: integer('receiver_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    content: text('content').notNull(),
    status: messageStatusEnum('status').notNull().default('sent'),
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('idx_messages_pair_created').on(t.senderId, t.receiverId, t.createdAt),
  ],
)

export const typingStatus = pgTable(
  'typing_status',
  {
    userId: integer('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    partnerId: integer('partner_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.partnerId] })],
)

export const sessions = pgTable('sessions', {
  id: varchar('id', { length: 128 }).primaryKey(),
  userId: integer('user_id').references(() => users.userId, {
    onDelete: 'cascade',
  }),
  data: text('data').notNull().default('{}'),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  lastAccess: timestamp('last_access', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    tokenId: serial('token_id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    codeHash: varchar('code_hash', { length: 64 }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('idx_password_reset_tokens_user_created').on(t.userId, t.createdAt),
  ],
)

export const feedback = pgTable('feedback', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }),
  email: varchar('email', { length: 100 }),
  phone: varchar('phone', { length: 20 }),
  campus: varchar('campus', { length: 100 }),
  nature: varchar('nature', { length: 50 }),
  message: text('message'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const notifications = pgTable(
  'notifications',
  {
    notificationId: serial('notification_id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    type: notificationTypeEnum('type').notNull(),
    title: varchar('title', { length: 140 }).notNull(),
    body: text('body').notNull(),
    href: varchar('href', { length: 255 }).notNull(),
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('idx_notifications_user_read_created').on(
      t.userId,
      t.isRead,
      t.createdAt,
    ),
  ],
)
