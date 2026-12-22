![UiTM STEP banner](public/images/STEP.svg)

# UiTM STEP (Student Talent Exchange Platform)

[![TanStack Start](https://img.shields.io/badge/TanStack_Start-React_19-330066?style=for-the-badge)](https://tanstack.com/start)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-PGlite_%2F_Drizzle-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://orm.drizzle.team/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4_%2B_shadcn%2Fui-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

> **Unifying the UiTM Ecosystem through a High-Trust, Student-Only Talent Marketplace.**

---

## The Vision

UiTM STEP is a centralized marketplace exclusively for the **34 campuses** of Universiti Teknologi MARA. Built to eliminate campus isolation, it lets verified UiTM students offer and hire academic, creative, technical, and tutoring services across every branch in Malaysia (priced in `MYR` / `RM`).

### Core Pillars
- **Verified Trust:** Mandatory 10-digit `@student.uitm.edu.my` registration with OTP email verification.
- **Campus & National Reach:** Filter between your home campus and all 34 UiTM campuses nationwide, with automatic fallback when a local branch has no matching flyers.
- **Accountable Student Settlements:** Structured order lifecycle (`Pending` → `Paid` → `Delivered` → `Complete`), on-platform chat with safety guardrails, and built-in infraction reporting.

---

## Key Features

### Dynamic Marketplace (`/marketplace`)
- **Campus & Skill Filtering:** Toggle between **Your Campus** and **All Campuses**, search by keyword, and filter by skill tags.
- **Sorting & View Modes:** SQL-backed sorting (**Newest**, **Best Selling**, **Highest Rated**, **Price: Low to High**, **Price: High to Low**) and a **Grid / List** view toggle.
- **Service Flyers:** Custom cover uploads (with client-side canvas compression) or discipline specimen plates, plus optional YouTube demo videos.

### Gig Studio, STEP-Pay Checkout & Dashboard (`/gigs/*`, `/checkout/$orderId`, `/dashboard`)
- **Gig CRUD:** Verified students can create, live-preview, edit, pause, or resume service flyers.
- **Order Lifecycle:** Buyers place orders and settle via STEP-Pay (FPX bank transfer / eWallet reference recording), sellers mark work delivered, and buyers confirm completion and leave 1–5 star reviews.
- **Buyer & Seller Dashboard:** Unified workspace with role switcher, search, status filters, quick actions, and seller analytics charts (6-month earnings trend and top active listing revenue).

### On-Platform Student Chat (`/chat`)
- **Two-Pane Messaging Workspace:** Real-time polling, optimistic sends, live typing indicators, unread message badges in the navbar, and a compact active-order context bar.
- **Safety Guardrails:** Detects off-platform links, phone numbers, and external chat handles with a confirmation prompt before sending.

### Student Profiles & Infraction Reporting (`/profile`, `/profile/$userId`)
- **Public Student Portfolio:** Displays campus badge, bio, overall rating, active flyers (sortable with Grid/List view), and buyer reviews (filterable by star rating, sortable, groupable by stars, with Cards/List view).
- **Account Settings:** Avatar upload with client-side resize (≤5 MB) and automatic cleanup, display name, 34-campus selector, bio, password change, and live public profile preview.
- **Infraction Reporting:** Shared report dialog across chat and public profiles (with duplicate pending-report and self-report guards) plus a **My Submitted Reports** status tracker on `/profile`.

---

## Tech Stack

| Component | Technology | Role |
| :--- | :--- | :--- |
| **Framework** | TanStack Start + Vite 8 + React 19 | Full-stack SSR, file-based routing, and server functions |
| **Language** | TypeScript 5.8 + Zod | End-to-end type safety and input validation |
| **UI & Styling** | Tailwind CSS v4 + shadcn/ui (`radix-nova`) + Lucide | Faculty Pinboard design system and accessible primitives |
| **Data & State** | TanStack Query + TanStack Form + TanStack Table | Server-state caching, forms, and tabular data |
| **Database** | Drizzle ORM + PostgreSQL / Embedded PGlite | Relational persistence (zero-config local PGlite or external Postgres) |
| **Auth** | `bcryptjs` + DB-backed HTTP-only sessions | Password hashing and secure session cookies |
| **Testing** | Vitest | Unit and server-function tests against in-memory PGlite |

---

## Project Structure

```text
├── drizzle/               # Committed PostgreSQL SQL migrations
├── public/                # Static brand marks, fonts, textures, and imagery
├── scripts/               # Production E2E smoke test runner (`e2e-smoke.mjs`)
├── src/
│   ├── components/        # Shared UI (Navbar, Footer, FlyerCard, GigFormStudio, dialogs, charts)
│   │   └── ui/            # shadcn/ui (Radix) primitives
│   ├── db/                # Drizzle schema, PGlite/Postgres driver, bootstrap, and seed script
│   ├── lib/               # UiTM 34-campus directory, guides catalog, email/RM helpers, utilities
│   ├── routes/            # TanStack Router pages, `/api/health`, and upload handlers
│   ├── server/            # Typed server functions (auth, marketplace, gigs, orders, dashboard, chat, profile, admin, mail, spaces, storage, rateLimit)
│   ├── styles/            # Tailwind v4 tokens and Faculty Pinboard styles
│   └── test/              # In-memory PGlite test harness
├── server.mjs             # Zero-dependency Node production HTTP server
├── Dockerfile             # Multi-stage Node 22 Alpine container image
├── docker-compose.yml     # Local/self-hosted App + PostgreSQL 16 stack
├── DESIGN.md              # Visual direction and design tokens
├── PRODUCT.md             # Product requirements and domain constraints
└── drizzle.config.ts      # Drizzle Kit configuration
```

---

## Installation & Setup

### Prerequisites
- **Node.js 22+** and **pnpm**

### Local Development (Zero-Config PGlite)
1. **Install dependencies:**
   ```bash
   pnpm install
   ```
2. **Configure environment (optional):**
   ```bash
   cp .env.example .env
   ```
   When `DATABASE_URL` is omitted, UiTM STEP automatically runs an embedded PostgreSQL instance via **PGlite** stored in `.data/pgdata` and seeds sample UiTM data on first boot.
3. **Start the dev server:**
   ```bash
   pnpm dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

### External PostgreSQL (Optional / Production)
Set `DATABASE_URL` in `.env` (e.g. `postgresql://postgres:postgres@localhost:5432/uitm_step`), then push the schema and seed:
```bash
pnpm db:push
pnpm db:seed
```

### Scripts
| Command | Description |
| :--- | :--- |
| `pnpm dev` | Start Vite + TanStack Start dev server on port `3000` |
| `pnpm build` | Build production client and server bundles (`dist/client`, `dist/server`) |
| `pnpm start` | Run the compiled production server (`server.mjs`, includes `/api/health`) |
| `pnpm typecheck` | Run TypeScript (`tsc --noEmit`) |
| `pnpm test` | Run Vitest unit test suite |
| `pnpm test:watch` | Run Vitest in watch mode |
| `pnpm test:e2e` | Run production HTTP E2E smoke suite against `server.mjs` |
| `pnpm db:generate` | Generate Drizzle SQL migrations under `drizzle/` |
| `pnpm db:migrate` | Apply committed Drizzle SQL migrations to PostgreSQL |
| `pnpm db:push` | Push Drizzle schema directly to PostgreSQL |
| `pnpm db:seed` | Seed demo students, tags, gigs, orders, and reviews |

### Deployment & CI
- **Production Server:** `pnpm build && pnpm start` launches `server.mjs` (serving `dist/client` static assets, SSR via `dist/server/server.js`, security headers, graceful shutdown, and `GET /api/health` readiness probe).
- **Docker Compose (App + PostgreSQL 16):** Run `docker compose up --build` to start PostgreSQL 16 (`postgres:16-alpine`) and the production app together with persistent `pgdata` and `uploads` volumes, then run `pnpm db:migrate` (and optional `pnpm db:seed`) against the database.
- **Standalone Docker:** Build with `docker build -t uitm-step .` and run with `docker run -p 3000:3000 --env-file .env uitm-step` (defaults to embedded PGlite inside `/app/.data`, or connect external PostgreSQL via `DATABASE_URL`).
- **Database Migrations:** Initial PostgreSQL migration is committed in `drizzle/0000_init.sql`. Demo seeding is automatically skipped on external PostgreSQL when `NODE_ENV=production` unless `AUTO_SEED_DEMO_DATA=true`.
- **Production Env Checklist:** Set `NODE_ENV=production`, `DATABASE_URL` (plus `DATABASE_SSL=true` for managed TLS Postgres), `SESSION_SECRET` (32+ random chars), `GOOGLE_CLIENT_ID`, `RESEND_API_KEY` (or `MAIL_WEBHOOK_URL`), and `DO_SPACES_*` (optional `DO_SPACES_CDN_URL`).
- **CI:** GitHub Actions workflow at `.github/workflows/ci.yml` runs `typecheck`, `test`, `build`, and `test:e2e` on pushes to `main` and pull requests.

---

## Security & Production Protocol

- **Parameterized Queries:** All database operations use Drizzle ORM query builders with bound parameters.
- **Strict Input Validation:** Every server function validates payloads with Zod schemas before touching the database.
- **Verified-Student Guards:** Write endpoints enforce verified `@student.uitm.edu.my` student sessions with a selected home campus and prevent banned users or self-targeting actions (self-orders, self-chat, self-reports).
- **Signed Sessions & Rate Limiting:** Passwords are hashed with `bcryptjs`; DB sessions are stored in PostgreSQL with `HttpOnly`, `SameSite=Lax` cookies (`Secure` in production, optional HMAC-SHA256 signing via `SESSION_SECRET`); auth, OTP resend, feedback, and chat endpoints enforce sliding-window throttling.
- **Transactional OTP & Production Gate:** `RESEND_API_KEY` or `MAIL_WEBHOOK_URL` sends 6-digit OTP emails; dev OTP hints are automatically suppressed when `NODE_ENV=production` unless `ALLOW_DEV_OTP=true`.
- **Media Storage & Integrity:** Cover images and avatars undergo client-side canvas resizing plus server-side MIME, 5 MB size, and binary magic-byte signature validation (JPG, PNG, WEBP), uploading to DigitalOcean Spaces (AWS SigV4) when `DO_SPACES_*` is configured or `.data/uploads/` locally.

---

## Legacy Parity Status
- [x] Admin Moderation Dashboard (`/admin`) for reviewing user reports, bans, appeals, orders, and feedback
- [x] Google OAuth 2.0 Sign-In (`@student.uitm.edu.my` domain-restricted), `/complete-registration`, and `/verify-email` OTP resume
- [x] Legal & Support pages (`/about`, `/faq`, `/feedback`, `/privacy`, `/terms`, `/how-it-works`, `/guides`, `/guides/$slug`)
- [x] Seller earnings & listing revenue analytics charts (`/dashboard`) and live chat typing indicator (`/chat`)
- [x] Production hardening (DigitalOcean Spaces uploads, OTP email delivery & production gate, rate limiting, `SESSION_SECRET` cookie signing)

---

<div align="center">
  <p><i>Originally developed as part of the <b>CSC264 and ISP250 group project</b> for <b>StepUp!</b>, modernized with TanStack Start.</i></p>
</div>
