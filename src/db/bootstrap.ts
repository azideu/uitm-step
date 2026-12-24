import bcrypt from 'bcryptjs'
import { count } from 'drizzle-orm'
import * as schema from './schema'

export const POSTGRES_DDL = `
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('student', 'admin', 'banned');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE gig_status AS ENUM ('active', 'inactive');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE order_status AS ENUM ('pending', 'paid', 'delivered', 'complete', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE transaction_status AS ENUM ('success', 'failed', 'pending');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE report_reason AS ENUM ('scam', 'fake_payment_proof', 'non_delivery', 'harassment', 'inappropriate_content', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE report_status AS ENUM ('pending', 'reviewed', 'dismissed', 'banned');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE appeal_status AS ENUM ('pending', 'approved', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE message_status AS ENUM ('sent', 'delivered');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE notification_type AS ENUM (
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
    'feedback_submitted'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS users (
  user_id SERIAL PRIMARY KEY,
  student_id VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  campus VARCHAR(100) NOT NULL,
  role user_role NOT NULL DEFAULT 'student',
  profile_picture VARCHAR(255),
  bio TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  otp_code VARCHAR(64),
  otp_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_campus_role ON users(campus, role);

CREATE TABLE IF NOT EXISTS gigs (
  gig_id SERIAL PRIMARY KEY,
  seller_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  category VARCHAR(100) NOT NULL,
  status gig_status NOT NULL DEFAULT 'active',
  image_url VARCHAR(255),
  youtube_url VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_gigs_status_created ON gigs(status, created_at);

CREATE TABLE IF NOT EXISTS tags (
  tag_id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS gig_tags (
  gig_id INTEGER NOT NULL REFERENCES gigs(gig_id) ON DELETE CASCADE,
  tag_id INTEGER NOT NULL REFERENCES tags(tag_id) ON DELETE CASCADE,
  PRIMARY KEY (gig_id, tag_id)
);

CREATE TABLE IF NOT EXISTS orders (
  order_id SERIAL PRIMARY KEY,
  buyer_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  gig_id INTEGER NOT NULL REFERENCES gigs(gig_id) ON DELETE CASCADE,
  status order_status NOT NULL DEFAULT 'pending',
  unit_price NUMERIC(10, 2),
  payment_proof_path VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_orders_buyer_status ON orders(buyer_id, status);

CREATE TABLE IF NOT EXISTS transactions (
  transaction_id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
  reference_number VARCHAR(50) NOT NULL UNIQUE,
  bank_name VARCHAR(100) NOT NULL,
  amount NUMERIC(10, 2) NOT NULL,
  status transaction_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reports (
  report_id SERIAL PRIMARY KEY,
  reporter_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  reported_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  reason report_reason NOT NULL,
  details TEXT,
  status report_status NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ban_appeals (
  appeal_id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  status appeal_status NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
  review_id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
  gig_id INTEGER NOT NULL REFERENCES gigs(gig_id) ON DELETE CASCADE,
  buyer_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  seller_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS unique_order_review ON reviews(order_id);

CREATE TABLE IF NOT EXISTS messages (
  message_id SERIAL PRIMARY KEY,
  sender_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  receiver_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  status message_status NOT NULL DEFAULT 'sent',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_messages_pair_created ON messages(sender_id, receiver_id, created_at);

CREATE TABLE IF NOT EXISTS typing_status (
  user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  partner_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, partner_id)
);

CREATE TABLE IF NOT EXISTS sessions (
  id VARCHAR(128) PRIMARY KEY,
  user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
  data TEXT NOT NULL DEFAULT '{}',
  expires_at TIMESTAMPTZ NOT NULL,
  last_access TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  token_id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  code_hash VARCHAR(64) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_created ON password_reset_tokens(user_id, created_at);

CREATE TABLE IF NOT EXISTS feedback (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100),
  email VARCHAR(100),
  phone VARCHAR(20),
  campus VARCHAR(100),
  nature VARCHAR(50),
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  notification_id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title VARCHAR(140) NOT NULL,
  body TEXT NOT NULL,
  href VARCHAR(255) NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read_created ON notifications(user_id, is_read, created_at);

ALTER TABLE users ALTER COLUMN otp_code TYPE VARCHAR(64);
ALTER TABLE users ADD COLUMN IF NOT EXISTS otp_expires_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS unit_price NUMERIC(10, 2);
`

export async function seedDatabaseIfEmpty(
  db: any,
  opts: { force?: boolean } = {},
): Promise<{
  seeded: boolean
  users: number
  tags: number
  gigs: number
  orders: number
  reviews: number
}> {
  const existing = await db.select({ value: count() }).from(schema.users)
  const existingCount = Number(existing[0]?.value ?? 0)
  if (existingCount > 0 && !opts.force) {
    return {
      seeded: false,
      users: existingCount,
      tags: 0,
      gigs: 0,
      orders: 0,
      reviews: 0,
    }
  }

  if (opts.force) {
    await db.delete(schema.reviews)
    await db.delete(schema.orders)
    await db.delete(schema.gigTags)
    await db.delete(schema.gigs)
    await db.delete(schema.tags)
    await db.delete(schema.notifications)
    await db.delete(schema.passwordResetTokens)
    await db.delete(schema.sessions)
    await db.delete(schema.users)
  }

  const passwordHash = await bcrypt.hash('password', 10)

  const insertedUsers = await db
    .insert(schema.users)
    .values([
      {
        studentId: '2024000001',
        name: 'Admin Alpha',
        email: '2024000001@student.uitm.edu.my',
        password: passwordHash,
        campus: 'Kuala Terengganu',
        role: 'admin',
        isVerified: true,
      },
      {
        studentId: '2024000002',
        name: 'Admin Beta',
        email: '2024000002@student.uitm.edu.my',
        password: passwordHash,
        campus: 'Kuala Terengganu',
        role: 'admin',
        isVerified: true,
      },
      {
        studentId: '2024000003',
        name: 'Admin Gamma',
        email: '2024000003@student.uitm.edu.my',
        password: passwordHash,
        campus: 'Kuala Terengganu',
        role: 'admin',
        isVerified: true,
      },
      {
        studentId: '2024000004',
        name: 'Admin Delta',
        email: '2024000004@student.uitm.edu.my',
        password: passwordHash,
        campus: 'Kuala Terengganu',
        role: 'admin',
        isVerified: true,
      },
      {
        studentId: '2024000005',
        name: 'Student One',
        email: '2024000005@student.uitm.edu.my',
        password: passwordHash,
        campus: 'Shah Alam',
        role: 'student',
        isVerified: true,
        bio: 'Computer Science undergraduate at UiTM Shah Alam offering full-stack web fixes and STEM tutoring.',
      },
      {
        studentId: '2024000006',
        name: 'Student Two',
        email: '2024000006@student.uitm.edu.my',
        password: passwordHash,
        campus: 'Puncak Alam',
        role: 'student',
        isVerified: true,
        bio: 'UI/UX designer and data storyteller from UiTM Puncak Alam.',
      },
      {
        studentId: '2024000007',
        name: 'Student Three',
        email: '2024000007@student.uitm.edu.my',
        password: passwordHash,
        campus: 'Jengka',
        role: 'student',
        isVerified: true,
        bio: 'Academic editor, bilingual translator, and presentation slide designer at UiTM Jengka.',
      },
      {
        studentId: '2024000008',
        name: 'Student Four',
        email: '2024000008@student.uitm.edu.my',
        password: passwordHash,
        campus: 'Shah Alam',
        role: 'student',
        isVerified: true,
        bio: 'Backend developer and FYP brand identity creator based in Shah Alam.',
      },
      {
        studentId: '2024000009',
        name: 'Student Five',
        email: '2024000009@student.uitm.edu.my',
        password: passwordHash,
        campus: 'Seri Iskandar',
        role: 'student',
        isVerified: true,
        bio: 'Visual designer and career portfolio reviewer from UiTM Seri Iskandar.',
      },
    ])
    .returning({ userId: schema.users.userId, studentId: schema.users.studentId })

  const userByIndex = new Map<number, number>()
  insertedUsers.forEach((u: { userId: number }, idx: number) => {
    userByIndex.set(idx + 1, u.userId)
  })
  const uId = (legacyNum: number) => userByIndex.get(legacyNum)!

  const insertedTags = await db
    .insert(schema.tags)
    .values([
      { name: 'Programming' },
      { name: 'Design' },
      { name: 'Writing' },
      { name: 'Tutor' },
      { name: 'Video' },
    ])
    .returning({ tagId: schema.tags.tagId, name: schema.tags.name })

  const tagByIndex = new Map<number, number>()
  insertedTags.forEach((t: { tagId: number }, idx: number) => {
    tagByIndex.set(idx + 1, t.tagId)
  })
  const tId = (legacyNum: number) => tagByIndex.get(legacyNum)!

  const seedGigs: Array<{
    legacySeller: number
    title: string
    description: string
    price: string
    category: string
    legacyTag: number
    imageUrl?: string
  }> = [
    {
      legacySeller: 5,
      title: 'Web Development Fixes',
      description: 'I will fix your HTML/CSS bugs.',
      price: '50.00',
      category: 'Tech',
      legacyTag: 1,
      imageUrl: '/images/cat_programming.jpg',
    },
    {
      legacySeller: 8,
      title: 'Logo Design for FYP',
      description: 'Minimalist logo design for your final year project.',
      price: '30.00',
      category: 'Creative',
      legacyTag: 2,
      imageUrl: '/images/cat_design.jpg',
    },
    {
      legacySeller: 5,
      title: 'Calculus Tutoring',
      description: '1 hour 1-on-1 calculus tutoring.',
      price: '20.00',
      category: 'Education',
      legacyTag: 4,
      imageUrl: '/images/guide_time.jpg',
    },
    {
      legacySeller: 5,
      title: 'Data Entry',
      description: 'Fast data entry using Excel. 1000 rows.',
      price: '15.00',
      category: 'Admin',
      legacyTag: 3,
    },
    {
      legacySeller: 9,
      title: 'Resume Review',
      description: 'I will review and edit your resume.',
      price: '10.00',
      category: 'Career',
      legacyTag: 3,
      imageUrl: '/images/guide_portfolio.jpg',
    },
    {
      legacySeller: 5,
      title: 'Video Editing for Assignment',
      description: 'I will edit your 5-min assignment video.',
      price: '40.00',
      category: 'Creative',
      legacyTag: 5,
      imageUrl: '/images/cat_video.jpg',
    },
    {
      legacySeller: 8,
      title: 'PHP Script Creation',
      description: 'Small PHP script for your project.',
      price: '60.00',
      category: 'Tech',
      legacyTag: 1,
    },
    {
      legacySeller: 9,
      title: 'Flyer Design for Event',
      description: 'Eye-catching flyer for UiTM events.',
      price: '25.00',
      category: 'Creative',
      legacyTag: 2,
    },
    {
      legacySeller: 5,
      title: 'Physics Tutoring',
      description: '1 hour physics tutoring.',
      price: '20.00',
      category: 'Education',
      legacyTag: 4,
    },
    {
      legacySeller: 8,
      title: 'Python Web Scraper',
      description: 'Scrape small websites for data.',
      price: '45.00',
      category: 'Tech',
      legacyTag: 1,
    },
    {
      legacySeller: 9,
      title: 'UI/UX Prototype in Figma',
      description: '3 screens mockup.',
      price: '35.00',
      category: 'Creative',
      legacyTag: 2,
    },
    {
      legacySeller: 7,
      title: 'Proofreading Essay',
      description: 'Up to 2000 words.',
      price: '15.00',
      category: 'Writing',
      legacyTag: 3,
      imageUrl: '/images/cat_writing.jpg',
    },
    {
      legacySeller: 8,
      title: 'Java Debugging',
      description: 'Fix Java assignment bugs.',
      price: '25.00',
      category: 'Tech',
      legacyTag: 1,
    },
    {
      legacySeller: 9,
      title: 'Custom Illustration',
      description: 'Small digital illustration.',
      price: '20.00',
      category: 'Creative',
      legacyTag: 2,
    },
    {
      legacySeller: 7,
      title: 'Translate English to Malay',
      description: 'Up to 1500 words.',
      price: '18.00',
      category: 'Writing',
      legacyTag: 3,
    },
    {
      legacySeller: 6,
      title: 'Mobile App UI Design',
      description: '5 screens high-fidelity mockup in Figma.',
      price: '55.00',
      category: 'Creative',
      legacyTag: 2,
      imageUrl: '/images/guide_portfolio.jpg',
    },
    {
      legacySeller: 7,
      title: 'Presentation Slides Design',
      description: 'Modern and professional slides for your assessment.',
      price: '20.00',
      category: 'Creative',
      legacyTag: 2,
    },
    {
      legacySeller: 8,
      title: 'SQL Database Optimization',
      description: 'Improve your project database performance.',
      price: '40.00',
      category: 'Tech',
      legacyTag: 1,
    },
    {
      legacySeller: 9,
      title: 'Poster Design',
      description: 'Creative posters for club events or coursework.',
      price: '25.00',
      category: 'Creative',
      legacyTag: 2,
    },
    {
      legacySeller: 5,
      title: 'Malay Literature Tutoring',
      description: 'Deep dive into literature analysis.',
      price: '20.00',
      category: 'Education',
      legacyTag: 4,
    },
    {
      legacySeller: 6,
      title: 'Article Writing',
      description: '1000 words article for your blog or assignment.',
      price: '30.00',
      category: 'Writing',
      legacyTag: 3,
    },
    {
      legacySeller: 7,
      title: 'Sound Mixing',
      description: 'Quality audio mixing for your video project.',
      price: '35.00',
      category: 'Creative',
      legacyTag: 5,
    },
    {
      legacySeller: 8,
      title: 'C++ Assignment Help',
      description: 'Algorithm and data structure debugging.',
      price: '30.00',
      category: 'Tech',
      legacyTag: 1,
    },
    {
      legacySeller: 9,
      title: 'Business Plan Template',
      description: 'Ready-to-use template for Entrepreneurship projects.',
      price: '15.00',
      category: 'Writing',
      legacyTag: 3,
    },
    {
      legacySeller: 5,
      title: 'Lab Report Proofreading',
      description: 'Scientific report checking for accuracy.',
      price: '20.00',
      category: 'Writing',
      legacyTag: 3,
    },
    {
      legacySeller: 6,
      title: 'Excel Dashboard Creation',
      description: 'Visualize your data with charts and pivots.',
      price: '50.00',
      category: 'Tech',
      legacyTag: 1,
    },
    {
      legacySeller: 7,
      title: 'Infographic Design',
      description: 'Turn your data into beautiful visuals.',
      price: '30.00',
      category: 'Creative',
      legacyTag: 2,
    },
  ]

  const baseDate = Date.UTC(2026, 10, 1, 9, 0, 0)
  const insertedGigs = await db
    .insert(schema.gigs)
    .values(
      seedGigs.map((g, idx) => ({
        sellerId: uId(g.legacySeller),
        title: g.title,
        description: g.description,
        price: g.price,
        category: g.category,
        status: 'active' as const,
        imageUrl: g.imageUrl ?? null,
        createdAt: new Date(baseDate + idx * 3600_000),
      })),
    )
    .returning({ gigId: schema.gigs.gigId })

  const gigByIndex = new Map<number, number>()
  insertedGigs.forEach((g: { gigId: number }, idx: number) => {
    gigByIndex.set(idx + 1, g.gigId)
  })
  const gId = (legacyNum: number) => gigByIndex.get(legacyNum)!

  await db.insert(schema.gigTags).values(
    seedGigs.map((g, idx) => ({
      gigId: gId(idx + 1),
      tagId: tId(g.legacyTag),
    })),
  )

  const seedOrders: Array<{ buyer: number; gig: number; seller: number; rating: number; text: string }> = [
    { buyer: 6, gig: 1, seller: 5, rating: 5, text: 'Excellent service, fixed my HTML/CSS bug in minutes!' },
    { buyer: 7, gig: 1, seller: 5, rating: 4, text: 'Good work, very helpful response.' },
    { buyer: 8, gig: 2, seller: 8, rating: 5, text: 'Super cool logo design, matches our FYP theme perfectly.' },
    { buyer: 9, gig: 2, seller: 8, rating: 5, text: 'Highly creative! The custom illustration is fantastic.' },
    { buyer: 5, gig: 3, seller: 5, rating: 5, text: 'Clear explanation on calculus topics, helped with assignment!' },
    { buyer: 6, gig: 4, seller: 5, rating: 4, text: 'Accurate data entry, clean work.' },
    { buyer: 7, gig: 4, seller: 5, rating: 5, text: 'Super fast delivery of my Excel data entries.' },
    { buyer: 7, gig: 5, seller: 9, rating: 5, text: 'Great feedback on my resume. Got selected for interview!' },
    { buyer: 8, gig: 6, seller: 5, rating: 5, text: 'Excellent editing, the transitions are very clean and professional.' },
    { buyer: 9, gig: 7, seller: 8, rating: 5, text: 'Very robust PHP script, solved our database retrieval issues.' },
    { buyer: 5, gig: 8, seller: 9, rating: 5, text: 'Amazing flyer design! Standard is very high.' },
    { buyer: 6, gig: 9, seller: 5, rating: 5, text: 'Helped me understand physics concepts so clearly.' },
    { buyer: 7, gig: 10, seller: 8, rating: 4, text: 'Simple python scraper, runs perfectly.' },
    { buyer: 8, gig: 11, seller: 9, rating: 5, text: 'The Figma prototype is stunning and interactive.' },
    { buyer: 9, gig: 12, seller: 7, rating: 5, text: 'Perfect proofreading, corrected all grammatical errors.' },
    { buyer: 5, gig: 13, seller: 8, rating: 5, text: 'Helped debug my Java project, very clear explanation.' },
    { buyer: 6, gig: 14, seller: 9, rating: 5, text: 'Fabulous illustration, very creative style.' },
    { buyer: 7, gig: 15, seller: 7, rating: 4, text: 'Very accurate translation to Malay. Fast delivery.' },
    { buyer: 8, gig: 16, seller: 6, rating: 5, text: 'Highly detailed UI design, very professional Figma layout.' },
    { buyer: 9, gig: 17, seller: 7, rating: 5, text: 'Slide design is clean, sleek, and matches my topic.' },
    { buyer: 5, gig: 18, seller: 8, rating: 5, text: 'Optimized query runs 10x faster now, great work!' },
    { buyer: 6, gig: 19, seller: 9, rating: 5, text: 'Beautiful club event posters! Highly satisfied.' },
    { buyer: 7, gig: 20, seller: 5, rating: 5, text: 'The literature analysis helped me secure an A.' },
    { buyer: 8, gig: 21, seller: 6, rating: 5, text: 'Well-written article, zero plagiarism detected.' },
    { buyer: 9, gig: 22, seller: 7, rating: 4, text: 'Sound is balanced and clean. Thanks!' },
    { buyer: 5, gig: 23, seller: 8, rating: 5, text: 'Great helper with C++ assignments, very clear logic.' },
    { buyer: 6, gig: 24, seller: 9, rating: 5, text: 'Template is easy to use and very comprehensive.' },
    { buyer: 7, gig: 25, seller: 5, rating: 5, text: 'Lab report check was meticulous and helpful.' },
    { buyer: 8, gig: 26, seller: 6, rating: 5, text: 'The Excel dashboard is fully interactive, beautiful colors.' },
    { buyer: 9, gig: 27, seller: 7, rating: 5, text: 'Amazing infographic design, made complex data readable.' },
  ]

  const insertedOrders = await db
    .insert(schema.orders)
    .values(
      seedOrders.map((o) => ({
        buyerId: uId(o.buyer),
        gigId: gId(o.gig),
        unitPrice: seedGigs[o.gig - 1].price,
        status: 'complete' as const,
      })),
    )
    .returning({ orderId: schema.orders.orderId })

  await db.insert(schema.reviews).values(
    seedOrders.map((o, idx) => ({
      orderId: insertedOrders[idx].orderId,
      gigId: gId(o.gig),
      buyerId: uId(o.buyer),
      sellerId: uId(o.seller),
      rating: o.rating,
      reviewText: o.text,
    })),
  )

  return {
    seeded: true,
    users: insertedUsers.length,
    tags: insertedTags.length,
    gigs: insertedGigs.length,
    orders: insertedOrders.length,
    reviews: seedOrders.length,
  }
}
