import { createFileRoute, Link } from '@tanstack/react-router'
import { Separator } from '@/components/ui/separator'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import { CANONICAL_FULL_NAME, SUPPORT_EMAIL } from '../lib/uitm'

export const Route = createFileRoute('/privacy')({
  component: PrivacyPage,
})

const PRIVACY_SECTIONS = [
  { id: 'commitment', label: '1. Scope & Commitment' },
  { id: 'collection', label: '2. Information We Collect' },
  { id: 'purpose', label: '3. How We Use Data' },
  { id: 'sharing', label: '4. Visibility & Sharing' },
  { id: 'retention', label: '5. Data Retention' },
  { id: 'rights', label: '6. Your Data Rights' },
  { id: 'cookies', label: '7. Sessions & Cookies' },
  { id: 'security', label: '8. Security Measures' },
  { id: 'updates', label: '9. Policy Updates' },
  { id: 'contact', label: '10. Contact' },
] as const

function PrivacyPage() {
  const { currentUser } = Route.useRouteContext()

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />

      <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 py-10 sm:px-6 lg:px-10">
        <div className="lg:grid lg:grid-cols-[240px_1fr] lg:gap-10">
          <aside className="mb-6 lg:sticky lg:top-24 lg:mb-0 lg:self-start">
            <nav
              aria-label="Privacy policy sections"
              className="rounded-xl border border-[#DCD3EC] bg-white p-4"
            >
              <h2 className="text-xs font-bold text-[#330066]">On this page</h2>
              <ul className="mt-3 space-y-1.5 text-xs">
                {PRIVACY_SECTIONS.map((s) => (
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
                  to="/terms"
                  className="block rounded-md px-2 py-1 text-[#330066] hover:bg-[#F2EFF7]"
                >
                  Read Terms of Service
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
              Privacy Policy
            </h1>
            <p className="mt-2 font-mono text-xs text-[#65577B]">
              Last updated: December 2026
            </p>

            <Separator className="my-6 bg-[#E5DFEF]" />

            <div className="max-w-[70ch] text-sm leading-relaxed text-[#4B3D60]">
              <p>
                <span className="font-semibold text-[#14111D]">
                  {CANONICAL_FULL_NAME}
                </span>{' '}
                respects the privacy of every student across UiTM&apos;s 34
                campuses. This policy explains what information we collect, why
                we collect it, how it is protected, and how you can exercise
                your data rights.
              </p>

              <section id="commitment" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  1. Scope &amp; Data Protection Commitment
                </h2>
                <p className="mt-2.5">
                  Our data handling practices align with Malaysia&apos;s{' '}
                  <span className="font-semibold text-[#14111D]">
                    Personal Data Protection Act 2010 (PDPA)
                  </span>{' '}
                  and established international data protection principles. We
                  collect only the information needed to verify UiTM student
                  status and operate the marketplace safely.
                </p>
              </section>

              <section id="collection" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  2. Information We Collect
                </h2>
                <ul className="mt-2.5 list-disc space-y-2 pl-5">
                  <li>
                    <span className="font-semibold text-[#14111D]">
                      Identity &amp; Campus Data:
                    </span>{' '}
                    Display name, 10-digit UiTM student ID, and home UiTM branch
                    campus.
                  </li>
                  <li>
                    <span className="font-semibold text-[#14111D]">
                      Contact Data:
                    </span>{' '}
                    Your official{' '}
                    <span className="font-mono text-xs text-[#330066]">
                      @student.uitm.edu.my
                    </span>{' '}
                    email address, plus a Malaysian mobile number when voluntarily
                    submitted via the feedback form.
                  </li>
                  <li>
                    <span className="font-semibold text-[#14111D]">
                      Marketplace &amp; Profile Data:
                    </span>{' '}
                    Profile bio, avatar image, published gig listings and cover
                    images, order history,{' '}
                    <span className="font-mono text-xs text-[#330066]">
                      STEP-TXN-*
                    </span>{' '}
                    payment reference records, reviews, and on-platform chat
                    messages.
                  </li>
                  <li>
                    <span className="font-semibold text-[#14111D]">
                      Trust &amp; Safety Records:
                    </span>{' '}
                    Infraction reports, ban appeal statements, and moderator
                    notes used to resolve disputes and enforce platform rules.
                  </li>
                  <li>
                    <span className="font-semibold text-[#14111D]">
                      Session Metadata:
                    </span>{' '}
                    Server-backed session identifiers and expiration timestamps
                    required to keep you signed in securely.
                  </li>
                </ul>
              </section>

              <section id="purpose" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  3. Purpose &amp; Lawful Basis for Processing
                </h2>
                <p className="mt-2.5">
                  We process your personal data based on your registration
                  consent, performance of marketplace interactions you initiate,
                  and our legitimate interest in keeping the student network
                  verified and safe:
                </p>
                <ul className="mt-2.5 list-disc space-y-2 pl-5">
                  <li>
                    Verifying active UiTM student status via OTP before granting
                    marketplace posting, ordering, or chat access.
                  </li>
                  <li>
                    Supporting local-campus and all-34-campus discovery and
                    delivering order status updates.
                  </li>
                  <li>
                    Investigating infraction reports, reviewing ban appeals, and
                    responding to support feedback.
                  </li>
                </ul>
              </section>

              <section id="sharing" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  4. Visibility &amp; Information Sharing
                </h2>
                <p className="mt-2.5">
                  We do not sell or rent student data to third parties. Your
                  public display name, campus badge, avatar, bio, active service
                  flyers, and received reviews are visible to marketplace
                  visitors so peers can evaluate services. Private messages,
                  submitted infraction reports, ban appeals, and feedback entries
                  are visible only to the relevant participants and authorized
                  platform administrators.
                </p>
              </section>

              <section id="retention" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  5. Data Retention
                </h2>
                <p className="mt-2.5">
                  We retain account, order, and moderation records only for as
                  long as necessary to operate UiTM STEP, preserve accurate
                  transaction and review history, and prevent repeat abuse from
                  suspended accounts. Expired login sessions are automatically
                  invalidated.
                </p>
              </section>

              <section id="rights" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  6. Your Data Protection Rights
                </h2>
                <p className="mt-2.5">
                  Under the PDPA and comparable data protection standards, you
                  may request access to your personal data, update inaccurate
                  profile details directly from{' '}
                  <Link
                    to="/profile"
                    className="font-semibold text-[#330066] underline underline-offset-4"
                  >
                    Profile Settings
                  </Link>
                  , or request account deactivation and data deletion by
                  contacting support.
                </p>
              </section>

              <section id="cookies" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  7. Sessions &amp; Cookies
                </h2>
                <p className="mt-2.5">
                  UiTM STEP uses a single essential{' '}
                  <span className="font-mono text-xs text-[#330066]">
                    HttpOnly
                  </span>
                  ,{' '}
                  <span className="font-mono text-xs text-[#330066]">
                    SameSite=Lax
                  </span>{' '}
                  session cookie solely to maintain authenticated sessions. We do
                  not embed third-party advertising trackers or behavioral ad
                  cookies.
                </p>
              </section>

              <section id="security" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  8. Security Measures
                </h2>
                <p className="mt-2.5">
                  Passwords are stored as salted{' '}
                  <span className="font-mono text-xs text-[#330066]">
                    bcrypt
                  </span>{' '}
                  hashes, database access uses parameterized Drizzle ORM
                  queries, and uploaded cover images and avatars undergo
                  server-side MIME, file-size (≤5 MB), and binary magic-byte
                  verification.
                </p>
              </section>

              <section id="updates" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  9. Updates to This Policy
                </h2>
                <p className="mt-2.5">
                  We may revise this Privacy Policy when new features or
                  compliance updates ship. Material changes will be reflected in
                  the &ldquo;Last updated&rdquo; date at the top of this page.
                </p>
              </section>

              <section id="contact" className="scroll-mt-24">
                <h2 className="mt-8 font-display text-xl font-bold text-[#14111D]">
                  10. Contact
                </h2>
                <p className="mt-2.5">
                  To submit a data access, correction, or deletion request,
                  email{' '}
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="font-mono font-semibold text-[#330066] underline underline-offset-4"
                  >
                    {SUPPORT_EMAIL}
                  </a>{' '}
                  or reach us via the{' '}
                  <Link
                    to="/feedback"
                    className="font-semibold text-[#330066] underline underline-offset-4"
                  >
                    Feedback page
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
