import { createFileRoute, Link } from '@tanstack/react-router'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import { Separator } from '@/components/ui/separator'
import { CANONICAL_FULL_NAME, SUPPORT_EMAIL } from '../lib/uitm'

export const Route = createFileRoute('/terms')({
  component: TermsPage,
})

const TERMS_SECTIONS = [
  { id: 'acceptance', label: '1. Acceptance of Terms' },
  { id: 'eligibility', label: '2. Student Eligibility & Accounts' },
  { id: 'conduct', label: '3. Platform Rules & Conduct' },
  { id: 'orders', label: '4. Services, Orders & Settlement' },
  { id: 'moderation', label: '5. Reviews, Reports & Moderation' },
  { id: 'ip', label: '6. Intellectual Property' },
  { id: 'termination', label: '7. Account Suspension' },
  { id: 'liability', label: '8. Liability & Changes' },
  { id: 'contact', label: '9. Contact Information' },
] as const

function TermsPage() {
  const { currentUser } = Route.useRouteContext()

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />

      <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 py-10 sm:px-6 lg:px-10">
        <div className="lg:grid lg:grid-cols-[240px_1fr] lg:gap-10">
          <aside className="mb-6 lg:sticky lg:top-24 lg:mb-0 lg:self-start">
            <nav
              aria-label="Terms sections"
              className="rounded-xl border border-[#DCD3EC] bg-white p-4"
            >
              <h2 className="text-xs font-bold text-[#330066]">On this page</h2>
              <ul className="mt-3 space-y-1.5 text-xs">
                {TERMS_SECTIONS.map((s) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className="block rounded-md px-2 py-1 text-[#4B3D60] transition-colors hover:bg-[#F2EFF7] hover:text-[#330066]"
                    >
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
              <Separator className="my-3 bg-[#E5DFEF]" />
              <div className="space-y-1.5 text-xs font-semibold">
                <Link
                  to="/privacy"
                  className="block rounded-md px-2 py-1 text-[#330066] hover:bg-[#F2EFF7]"
                >
                  Read Privacy Policy
                </Link>
                <Link
                  to="/feedback"
                  className="block rounded-md px-2 py-1 text-[#4B3D60] hover:bg-[#F2EFF7] hover:text-[#330066]"
                >
                  Contact Support
                </Link>
              </div>
            </nav>
          </aside>

          <article className="rounded-xl border border-[#DCD3EC] bg-white p-6 shadow-[0_12px_26px_-10px_rgba(27,17,43,0.08)] sm:p-10">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#330066]">
              Terms of Service
            </h1>
            <p className="mt-2 font-mono text-xs text-[#65577B]">
              Last updated: December 2026
            </p>

            <Separator className="my-6 bg-[#E5DFEF]" />

            <div className="max-w-[70ch] text-sm leading-relaxed text-[#4B3D60]">
              <p>
                Welcome to{' '}
                <span className="font-semibold text-[#14111D]">
                  {CANONICAL_FULL_NAME}
                </span>
                . These Terms of Service govern your access to and use of the
                UiTM STEP marketplace, on-platform messaging, order workflow,
                and support tools. By registering or using the platform, you
                agree to follow these rules.
              </p>

              <section id="acceptance" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  1. Acceptance of Terms
                </h2>
                <p className="mt-2.5">
                  By creating a verified student account, browsing listings,
                  placing an order, or publishing a service flyer on UiTM STEP,
                  you confirm that you have read and agree to these Terms and our{' '}
                  <Link
                    to="/privacy"
                    className="font-semibold text-[#330066] underline underline-offset-4"
                  >
                    Privacy Policy
                  </Link>
                  . If you do not agree, do not use the platform.
                </p>
              </section>

              <section id="eligibility" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  2. Student Eligibility &amp; Verified Accounts
                </h2>
                <ul className="mt-2.5 list-disc space-y-2 pl-5">
                  <li>
                    <span className="font-semibold text-[#14111D]">
                      UiTM Student Gate:
                    </span>{' '}
                    UiTM STEP is restricted exclusively to verified Universiti
                    Teknologi MARA students across all 34 campuses. Registration
                    requires a valid 10-digit{' '}
                    <span className="font-mono text-xs text-[#330066]">
                      @student.uitm.edu.my
                    </span>{' '}
                    email address and OTP verification.
                  </li>
                  <li>
                    <span className="font-semibold text-[#14111D]">
                      Account Security:
                    </span>{' '}
                    You are responsible for keeping your password confidential
                    and for all activity carried out under your student account.
                    Accounts may not be shared or transferred to external
                    parties.
                  </li>
                  <li>
                    <span className="font-semibold text-[#14111D]">
                      Accurate Profile &amp; Campus Details:
                    </span>{' '}
                    You agree to keep your display name and assigned UiTM branch
                    campus accurate so local handover expectations remain
                    transparent to peers.
                  </li>
                </ul>
              </section>

              <section id="conduct" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  3. Platform Rules &amp; Prohibited Conduct
                </h2>
                <p className="mt-2.5">
                  To protect campus trust, you must use UiTM STEP honestly and
                  lawfully. The following actions are strictly prohibited:
                </p>
                <ul className="mt-2.5 list-disc space-y-2 pl-5">
                  <li>
                    Publishing misleading service descriptions, stolen portfolio
                    samples, or prohibited/illegal goods and services.
                  </li>
                  <li>
                    Moving transactions off-platform to evade order tracking or
                    submitting fabricated bank transfer or eWallet payment
                    references.
                  </li>
                  <li>
                    Harassing, threatening, spamming, or defrauding fellow
                    students in on-platform chat or reviews.
                  </li>
                  <li>
                    Attempting to bypass authentication checks, submit fake
                    infraction reports, or manipulate review scores through
                    duplicate orders.
                  </li>
                </ul>
              </section>

              <section id="orders" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  4. Student Services, Orders &amp; Settlement
                </h2>
                <p className="mt-2.5">
                  UiTM STEP connects student buyers and student sellers using a
                  structured four-stage workflow (
                  <span className="font-mono text-xs text-[#330066]">
                    Pending → Paid → Delivered → Complete
                  </span>
                  , plus <span className="font-mono text-xs">Cancelled</span>)
                  priced in Malaysian Ringgit (RM). When settling an order via
                  STEP-Pay, the platform records a traceable{' '}
                  <span className="font-mono text-xs text-[#330066]">
                    STEP-TXN-*
                  </span>{' '}
                  transaction reference for buyer and seller accountability.
                </p>
                <p className="mt-2.5">
                  Specific deliverables, revision limits, handover formats, and
                  deadlines are agreed directly between the buyer and seller
                  through on-platform chat. UiTM STEP acts as a student
                  marketplace facilitator and does not provide automated escrow
                  or act as a party to individual peer agreements.
                </p>
              </section>

              <section id="moderation" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  5. Reviews, Reporting &amp; Moderation
                </h2>
                <p className="mt-2.5">
                  Buyers may submit a 1–5 star review once an order reaches the{' '}
                  <span className="font-mono text-xs text-[#330066]">
                    Complete
                  </span>{' '}
                  stage. Students can also report suspected scams, fake payment
                  proof, non-delivery, harassment, or inappropriate listings
                  directly from chat or public profiles. Platform moderators
                  review submitted reports and may update order states or
                  suspend accounts when trust rules are breached.
                </p>
              </section>

              <section id="ip" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  6. Intellectual Property &amp; Uploaded Content
                </h2>
                <p className="mt-2.5">
                  You retain ownership of original gig descriptions, flyer
                  images, and avatars you upload to UiTM STEP. By posting a
                  service flyer, you grant UiTM STEP a limited license to host
                  and display that content to other verified students on the
                  platform while your listing or profile remains active.
                </p>
              </section>

              <section id="termination" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  7. Account Suspension &amp; Appeals
                </h2>
                <p className="mt-2.5">
                  Accounts found in violation of these Terms may be suspended by
                  platform administrators. Suspension immediately deactivates
                  active service flyers and restricts marketplace access.
                  Suspended students retain access to{' '}
                  <Link
                    to="/banned"
                    className="font-semibold text-[#330066] underline underline-offset-4"
                  >
                    /banned
                  </Link>{' '}
                  to view their standing and submit a one-time appeal for
                  moderator review.
                </p>
              </section>

              <section id="liability" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  8. Limitation of Liability &amp; Changes to Terms
                </h2>
                <p className="mt-2.5">
                  UiTM STEP is provided on an &ldquo;as is&rdquo; basis for the
                  UiTM student community. To the maximum extent permitted by
                  Malaysian law, UiTM STEP and its contributors are not liable
                  for indirect or consequential damages arising from peer
                  disputes, missed deadlines, or service quality disagreements.
                  We may update these Terms as the platform evolves; continued
                  use after updates constitutes acceptance of the revised Terms.
                </p>
              </section>

              <section id="contact" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  9. Contact Information
                </h2>
                <p className="mt-2.5">
                  Questions about these Terms can be sent to{' '}
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="font-mono font-semibold text-[#330066] underline underline-offset-4"
                  >
                    {SUPPORT_EMAIL}
                  </a>{' '}
                  or submitted through the{' '}
                  <Link
                    to="/feedback"
                    className="font-semibold text-[#330066] underline underline-offset-4"
                  >
                    Feedback &amp; Support form
                  </Link>
                  .
                </p>
              </section>
            </div>
          </article>
        </div>
      </main>

      <Footer />
    </div>
  )
}
