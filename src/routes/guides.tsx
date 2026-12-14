import { createFileRoute, Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'

export const Route = createFileRoute('/guides')({
  component: GuidesPage,
})

const GUIDES = [
  {
    id: 'portfolio',
    title: 'Building a Student Portfolio Flyer',
    image: '/images/guide_portfolio.jpg',
    summary:
      'Show concrete coursework samples, clear scope limits (word counts, revision caps), and realistic turnaround times.',
  },
  {
    id: 'pricing',
    title: 'Pricing Student Gigs in MYR (RM)',
    image: '/images/cat_design.jpg',
    summary:
      'Anchor rates to peer budgets (RM 10–RM 60 for focused tasks) while keeping deliverables explicit before payment.',
  },
  {
    id: 'time',
    title: 'Balancing Semester Deadlines & Orders',
    image: '/images/guide_time.jpg',
    summary:
      'Toggle listings inactive during exam weeks and confirm campus meetup windows early in on-platform chat.',
  },
]

function GuidesPage() {
  const { currentUser } = Route.useRouteContext()
  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />
      <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 py-12 sm:px-6">
        <h1 className="font-display text-3xl font-bold text-[#330066]">
          Student Seller & Buyer Guides
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#4B3D60]">
          Practical playbooks for scoping assignments, pricing in RM, and
          delivering safely across UiTM campuses.
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {GUIDES.map((g) => (
            <article
              key={g.id}
              id={g.id}
              className="flyer-paper scroll-mt-24 p-5"
            >
              <span aria-hidden="true" className="tape-pin-left" />
              <img
                src={g.image}
                alt={g.title}
                className="aspect-[16/10] w-full rounded-lg object-cover"
              />
              <h2 className="mt-4 text-lg font-bold text-[#330066]">
                {g.title}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#4B3D60]">
                {g.summary}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-10">
          <Button asChild size="lg" className="rounded-full px-6 font-bold">
            <Link
              to="/marketplace"
              search={{ search: '', campus: undefined, tag: '', page: 1 }}
            >
              Explore Active Student Listings
            </Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  )
}
