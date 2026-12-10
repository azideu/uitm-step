# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary — Verified UiTM students (dual buyers and sellers):** Students across Universiti Teknologi MARA's 34 campuses in Malaysia. Any verified student can hire peers for academic, creative, and technical tasks or list their own skills and services. Account creation and authentication strictly require a 10-digit `@student.uitm.edu.my` student email.
- **Secondary / Internal — Platform administrators:** Moderators who manage user roles (`student`, `admin`, `banned`), inspect disputed orders and payment receipts, resolve student-submitted infraction reports (`scam`, `fake_payment_proof`, `non_delivery`, `harassment`, `inappropriate_content`, `other`), and approve or reject ban appeals.
- **Out of scope:** External non-student clients and unverified public users.

## Product Purpose

UiTM STEP (**Student Talent Empowerment Platform**) is a live/pilot peer-to-peer student talent marketplace for the UiTM ecosystem, actively evolving beyond its origin as a CSC264 & ISP250 group project.

It exists to eliminate campus isolation by enabling verified UiTM students to discover, hire, and collaborate with student freelancers either within their own campus or across all 34 campuses nationwide. Success means sustained student adoption across campuses, completed peer-to-peer orders with clear handovers, and safe on-platform communication and settlement.

## Positioning

Built exclusively for verified UiTM students—every account is anchored to an official 10-digit `@student.uitm.edu.my` student ID—paired with campus-aware discovery ("My Campus" local proximity vs. "All Campuses" nationwide reach) priced in MYR (`RM`). Generic freelance marketplaces cannot truthfully offer a closed, student-ID-verified university network with campus-level handover filtering.

## Operating Context

- **Setting & localization:** Malaysian university campus ecosystem across 34 UiTM branches, MYR (`RM`) pricing, `Asia/Kuala_Lumpur` timezone.
- **Onboarding & access:** Registration via 10-digit `@student.uitm.edu.my` email and 6-digit OTP verification (`register.php`, `verify-email.php`) or Google OAuth with mandatory post-login campus selection (`complete-registration.php`). Suspended accounts are routed to `banned.php` with a one-time appeal flow.
- **Core workflows:**
  - Dual Buying / Selling command hub (`dashboard.php`) tracking spending, hires, earnings charts, listings, and order statuses.
  - Marketplace discovery (`marketplace.php`): 12 gigs per page, keyword and category-tag search, and "My Campus" vs. "All Campuses" filtering (automatically falling back to all campuses when a local campus has no listings).
  - Gig authoring and booking (`gigs/create.php`, `gigs/edit.php`, `gigs/details.php`): title, category, description, RM price, tags, ≤5MB cover image, optional YouTube trailer, reviews, and self-order / duplicate-active-order guards.
  - Real-time SSE workspace chat (`chat.php`): contacts sidebar, online/typing indicators, and an off-platform safety banner warning against external contact links or phone numbers (e.g., WhatsApp, Telegram, Discord).
  - Order lifecycle and checkout (`payment-gateway.php`): `pending` → `paid` → `delivered` → `complete` (plus `cancelled`), issuing `STEP-TXN-*` references and unlocking post-completion star ratings and reviews.
  - Moderation & support (`admin/index.php`): order/receipt inspection, role management, infraction resolution, and appeal review.
- **Supporting surfaces:** Student guides (`guides/portfolio.php`, `guides/pricing.php`, `guides/time.php`), `how-it-works.php`, `faq.php`, `feedback.php`, `about.php`, `terms.php`, and `privacy.php`.

## Capabilities and Constraints

- **Technical environment:** PHP 8.x (PDO) + MySQL 8.0, HTML5/CSS3/Vanilla JS, Tailwind CSS (CDN), DigitalOcean Spaces (S3 via `aws/aws-sdk-php`), DigitalOcean Droplet (Apache `.htaccess` clean URLs; `router.php` for local PHP built-in server), DB-backed sessions, CSRF tokens, global POST rate limiting (10 requests / 10 seconds), and client-side canvas image compression.
- **Binding constraints:**
  - Preserve the mandatory 10-digit `@student.uitm.edu.my` student verification gate.
  - Preserve local-campus vs. all-34-campuses marketplace filtering.
  - English-only UI for now (no Bahasa Melayu / bilingual requirement yet).
- **Canonical terminology & copy drift:** The canonical full name is **UiTM STEP (Student Talent Empowerment Platform)** (matching `USER_MANUAL.md` and `terms.php`). Existing copy drift to align over time: `README.md` and `index.php` currently use "Student Talent Exchange Platform", and `about.php` uses "Student Talent Engagement Platform".
- **Explicitly undecided product decisions:**
  - **Payment settlement roadmap:** `payment-gateway.php` currently runs simulated checkout (issuing `STEP-TXN-*` receipts and marking orders `paid` immediately), whereas `README.md` describes manual bank transfer / DuitNow proof verification; live payment gateway or real escrow integration is not yet decided.
  - **Institutional endorsement & credits:** Official UiTM affiliation/endorsement status and whether `about.php` preserves founding CSC264/ISP250 Group 6 credits or transitions to an active operations/team page remain open.
  - **Monetization & academic-integrity policy:** Platform fee model and explicit academic-integrity policy boundaries for academic-adjacent services are not yet defined.

## Brand Commitments

- **Canonical name:** UiTM STEP — Student Talent Empowerment Platform.
- **Domain & support contact in repo:** `uitmstep.app` (`README.md`), `support@step.uitm.edu.my` (`terms.php`).
- **Existing brand & media assets:** `assets/img/STEP.svg`, `assets/img/uitm_logo.png`, hero/category/guide imagery under `assets/img/`, and founding team portraits under `assets/img/team/`.
- **Voice:** Clear, direct, trustworthy peer-to-peer student voice.

## Evidence on Hand

- Working web application codebase with database schema (`db/schema.sql`) and seed fixtures (`db/seed.sql`).
- Written documentation and support content: `USER_MANUAL.md`, `faq.php`, `how-it-works.php`, `terms.php`, `privacy.php`, and three guides (`guides/portfolio.php`, `guides/pricing.php`, `guides/time.php`).
- Static image and SVG assets on disk under `assets/img/` and `assets/img/team/`.
- **Absences future work must not fabricate:** No verified real-student testimonials, live user counts, or real transaction metrics are on hand yet. The testimonials and fallback hero cards in `index.php` and the sandbox order in `payment-gateway.php` are static placeholders and must not be cited or expanded as verified user proof.

## Product Principles

1. **Verified campus trust first:** Student-ID-gated identity (`@student.uitm.edu.my`), on-platform chat warnings, infraction reporting, and transparent moderation are foundational to the marketplace.
2. **Bridge campus proximity with nationwide reach:** Prioritize local-campus discovery for easy handovers while seamlessly opening all 34 campuses for remote digital talent.
3. **Keep order state unambiguous and on-platform:** Every hire moves legibly through `pending` → `paid` → `delivered` → `complete` with clear accountability for buyer and seller.
4. **Serve dual-role students cohesively:** Because the same student both buys and sells, buying and selling workflows act as two modes of one workspace rather than separate products.
5. **Stay honest about platform reality:** Never invent testimonials, usage metrics, institutional endorsements, or payment/escrow guarantees that the live system does not back.
