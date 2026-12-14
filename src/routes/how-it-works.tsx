import { createFileRoute, Link } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'

export const Route = createFileRoute('/how-it-works')({
  component: HowItWorksPage,
})

const STEPS = [
  {
    stage: 'Pending',
    title: '1. Verify & Place Order',
    detail:
      'Sign in using your 10-digit @student.uitm.edu.my email, filter listings by your local campus or all 34 campuses, and place an order.',
  },
  {
    stage: 'Paid',
    title: '2. Confirm Settlement',
    detail:
      'Settle the agreed RM rate via on-platform checkout to receive a traceable STEP-TXN reference number.',
  },
  {
    stage: 'Delivered',
    title: '3. On-Platform Chat & Handover',
    detail:
      'Coordinate project files or campus meetup handovers directly inside UiTM STEP chat without moving off-platform.',
  },
  {
    stage: 'Complete',
    title: '4. Mark Complete & Review',
    detail:
      'Confirm receipt once deliverables match the brief and post a verified 1–5 star rating for your peer.',
  },
]

function HowItWorksPage() {
  const { currentUser } = Route.useRouteContext()
  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />
      <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 py-12 sm:px-6">
        <h1 className="font-display text-3xl font-bold text-[#330066]">
          How UiTM STEP Works
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#4B3D60]">
          Every peer-to-peer hire moves through four explicit order stages with
          verified student identities and on-platform accountability.
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <div key={s.stage} className="flyer-paper p-5">
              <span aria-hidden="true" className="tape-pin-left" />
              <Badge
                variant="secondary"
                className="rounded-md px-2.5 py-0.5 font-mono text-xs font-bold uppercase"
              >
                {s.stage}
              </Badge>
              <h2 className="mt-3 text-base font-bold text-[#1B112B]">
                {s.title}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#4B3D60]">
                {s.detail}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex gap-3">
          <Button asChild size="lg" className="rounded-full px-6 font-bold">
            <Link
              to="/marketplace"
              search={{ search: '', campus: undefined, tag: '', page: 1 }}
            >
              Browse Student Marketplace
            </Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  )
}
