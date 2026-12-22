# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary — Verified UiTM students (dual buyers and sellers):** Students across Universiti Teknologi MARA's 34 campuses in Malaysia. Any verified student can hire peers for academic, creative, and technical tasks or list their own skills and services. Account creation and authentication strictly require a 10-digit `@student.uitm.edu.my` student email.
- **Secondary / Internal — Platform administrators:** Moderators who manage user roles (`student`, `admin`, `banned`), inspect disputed orders and payment receipts, resolve student-submitted infraction reports (`scam`, `fake_payment_proof`, `non_delivery`, `harassment`, `inappropriate_content`, `other`), and approve or reject ban appeals.
- **Out of scope:** External non-student clients and unverified public users.

## Product Purpose

UiTM STEP (**Student Talent Exchange Platform**) is a live/pilot peer-to-peer student talent marketplace for the UiTM ecosystem, actively evolving beyond its origin as a CSC264 & ISP250 group project.

It exists to eliminate campus isolation by enabling verified UiTM students to discover, hire, and collaborate with student freelancers either within their own campus or across all 34 campuses nationwide. Success means sustained student adoption across campuses, completed peer-to-peer orders with clear handovers, and safe on-platform communication and settlement.

## Positioning

Built exclusively for verified UiTM students—every account is anchored to an official 10-digit `@student.uitm.edu.my` student ID—paired with campus-aware discovery ("My Campus" local proximity vs. "All Campuses" nationwide reach) priced in MYR (`RM`). Generic freelance marketplaces cannot truthfully offer a closed, student-ID-verified university network with campus-level handover filtering.

## Operating Context

- **Setting & localization:** Malaysian university campus ecosystem across 34 UiTM branches, RM pricing, `Asia/Kuala_Lumpur` timezone.
- **Onboarding & access:** Registration via 10-digit `@student.uitm.edu.my` email and 6-digit OTP verification (`/register`, `/verify-email`) or Google OAuth with mandatory post-login campus selection (`/complete-registration`). Suspended accounts are routed to `/banned` with a one-time appeal flow.
- **Core workflows:**
  - Dual Buying / Selling command hub (`/dashboard`) tracking spending, hires, seller analytics charts (6-month earnings trend and top listing revenue), listings, and order statuses.
  - Marketplace discovery (`/marketplace`): 12 gigs per page, keyword and category-tag search, SQL-backed sorting, and "My Campus" vs. "All Campuses" filtering (automatically falling back to all campuses when a local campus has no listings).
  - Gig authoring and booking (`/gigs/new`, `/gigs/$gigId/edit`, `/gigs/$gigId`): title, category, description, RM price, tags, ≤5MB cover image, optional YouTube trailer, reviews, and self-order / duplicate-active-order guards.
  - Real-time polling workspace chat (`/chat`): contacts sidebar, read receipts, live typing indicators, active-order context bar, and an off-platform safety warning against external contact links or phone numbers (e.g., WhatsApp, Telegram, Discord).
  - Order lifecycle and checkout (`/checkout/$orderId`): `pending` → `paid` → `delivered` → `complete` (plus `cancelled`), issuing `STEP-TXN-*` references and unlocking post-completion star ratings and reviews.
  - Moderation & support (`/admin`): order/receipt inspection, role management, infraction resolution, appeal review, and feedback triage.
- **Supporting surfaces:** Student guides (`/guides`, `/guides/$slug`), `/how-it-works`, `/faq`, `/feedback`, `/about`, `/terms`, and `/privacy`.

## Capabilities and Constraints

- **Technical environment:** TanStack Start + React 19 + TypeScript + Drizzle ORM + PostgreSQL (or zero-config embedded PGlite), Tailwind CSS v4 + shadcn/ui, DigitalOcean Spaces (AWS SigV4) with local fallback, transactional OTP mail (Resend / webhook), DB-backed sessions (optional `SESSION_SECRET` HMAC signing), sliding-window rate limiting, and client-side canvas image compression.
- **Binding constraints:**
  - Preserve the mandatory 10-digit `@student.uitm.edu.my` student verification gate.
  - Preserve local-campus vs. all-34-campuses marketplace filtering.
  - English-only UI for now (no Bahasa Melayu / bilingual requirement yet).
- **Canonical terminology:** The canonical full name is **UiTM STEP (Student Talent Exchange Platform)** (matching `README.md` and `src/lib/uitm.ts`; earlier PHP drafts drifted between "Empowerment" and "Engagement").
- **Explicitly undecided product decisions:**
  - **Payment settlement roadmap:** `/checkout/$orderId` currently runs simulated STEP-Pay checkout (issuing `STEP-TXN-*` receipts and marking orders `paid` immediately), whereas live payment gateway or real escrow integration is not yet decided.
  - **Institutional endorsement & credits:** Official UiTM affiliation/endorsement status and whether `/about` preserves founding CSC264/ISP250 Group 6 credits or transitions to an active operations/team page remain open.
  - **Monetization & academic-integrity policy:** Platform fee model and explicit academic-integrity policy boundaries for academic-adjacent services are not yet defined.

## Brand Commitments

- **Canonical name:** UiTM STEP — Student Talent Exchange Platform.
- **Domain & support contact in repo:** `uitmstep.app` (`README.md`), `support@step.uitm.edu.my` (`src/lib/uitm.ts`).
- **Existing brand & media assets:** `public/images/STEP.svg`, `public/images/uitm_logo.png`, `public/assets/plates/pinboard-linen-texture.png`, hero/category/guide imagery under `public/images/`, and founding team portraits under `public/images/team/`.
- **Voice:** Clear, direct, trustworthy peer-to-peer student voice.

## Evidence on Hand

- Working TanStack Start web application codebase with Drizzle PostgreSQL schema (`src/db/schema.ts`), initial SQL migration (`drizzle/0000_init.sql`), bootstrap seed fixtures (`src/db/bootstrap.ts`), and production HTTP server (`server.mjs`).
- Written documentation and support content: `README.md`, `DESIGN.md`, `src/lib/guides.ts`, and routes `/faq`, `/how-it-works`, `/terms`, `/privacy`, `/about`, and `/feedback`.
- Static image, font, texture, and SVG assets on disk under `public/`.
- **Absences future work must not fabricate:** No verified real-student testimonials, live user counts, or real transaction metrics are on hand yet. Seeded demo accounts, listings, and simulated STEP-Pay orders are fixtures only and must not be cited or expanded as verified user proof.

## Product Principles

1. **Verified campus trust first:** Student-ID-gated identity (`@student.uitm.edu.my`), on-platform chat warnings, infraction reporting, and transparent moderation are foundational to the marketplace.
2. **Bridge campus proximity with nationwide reach:** Prioritize local-campus discovery for easy handovers while seamlessly opening all 34 campuses for remote digital talent.
3. **Keep order state unambiguous and on-platform:** Every hire moves legibly through `pending` → `paid` → `delivered` → `complete` with clear accountability for buyer and seller.
4. **Serve dual-role students cohesively:** Because the same student both buys and sells, buying and selling workflows act as two modes of one workspace rather than separate products.
5. **Stay honest about platform reality:** Never invent testimonials, usage metrics, institutional endorsements, or payment/escrow guarantees that the live system does not back.
