import { createFileRoute, Link } from '@tanstack/react-router'
import { Globe, MapPin, ShieldCheck, Workflow } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import {
  CAMPUS_STATES,
  CANONICAL_FULL_NAME,
  UITM_CAMPUSES,
} from '../lib/uitm'

export const Route = createFileRoute('/about')({
  component: AboutPage,
})

const PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Verified Student Network',
    body: 'Every account is gated to an official 10-digit @student.uitm.edu.my email with OTP verification, keeping the marketplace closed to verified UiTM peers.',
  },
  {
    icon: Globe,
    title: 'Local & Nationwide Reach',
    body: 'Filter listings by your home branch for easy campus meetups or switch to All Campuses to hire and collaborate across all 34 UiTM branches in Malaysia.',
  },
  {
    icon: Workflow,
    title: 'Accountable Order Workflow',
    body: 'Orders move cleanly through Pending, Paid, Delivered, and Complete in MYR (RM), backed by on-platform chat warnings, peer reviews, and moderator review.',
  },
] as const

function AboutPage() {
  const { currentUser } = Route.useRouteContext()

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />

      <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 py-10 sm:px-6 lg:px-10">
        {/* Mission Header */}
        <section className="rounded-xl border border-[#DCD3EC] bg-white p-6 shadow-[0_12px_26px_-10px_rgba(27,17,43,0.08)] sm:p-10">
          <div className="max-w-[70ch]">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#330066]">
              About UiTM STEP
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#14111D]">
              <span className="font-semibold">{CANONICAL_FULL_NAME}</span> is a
              peer-to-peer student talent marketplace built for Universiti
              Teknologi MARA. It helps students discover, hire, and collaborate
              with peers for academic, creative, and technical tasks without
              being limited to a single campus.
            </p>
          </div>

          <Separator className="my-8 bg-[#E5DFEF]" />

          <div className="grid gap-6 md:grid-cols-3">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon
              return (
                <div
                  key={pillar.title}
                  className="rounded-lg border border-[#E5DFEF] bg-[#FAF9FC] p-5"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCD3EC] bg-white text-[#330066]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <h2 className="mt-3.5 text-base font-bold text-[#14111D]">
                    {pillar.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4B3D60]">
                    {pillar.body}
                  </p>
                </div>
              )
            })}
          </div>
        </section>

        {/* 34-Campus Network Directory */}
        <section className="mt-8 rounded-xl border border-[#DCD3EC] bg-white p-6 shadow-[0_12px_26px_-10px_rgba(27,17,43,0.08)] sm:p-10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold text-[#330066]">
                34-Campus UiTM Network
              </h2>
              <p className="mt-1.5 text-sm text-[#4B3D60]">
                Students from any of the{' '}
                <span className="font-mono font-bold text-[#330066] tabular-nums">
                  {UITM_CAMPUSES.length}
                </span>{' '}
                UiTM branch campuses below can register, publish service
                flyers, and toggle between local-campus and nationwide search.
              </p>
            </div>
            <Badge
              variant="outline"
              className="w-fit border-[#DCD3EC] bg-[#FAF9FC] font-mono text-xs font-bold text-[#330066] tabular-nums"
            >
              <MapPin className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
              {CAMPUS_STATES.length} States · {UITM_CAMPUSES.length} Campuses
            </Badge>
          </div>

          <Separator className="my-6 bg-[#E5DFEF]" />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CAMPUS_STATES.map((state) => {
              const branches = UITM_CAMPUSES.filter((c) => c.state === state)
              return (
                <div
                  key={state}
                  className="rounded-lg border border-[#E5DFEF] bg-[#FAF9FC] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#330066]">
                      {state}
                    </h3>
                    <span className="font-mono text-xs text-[#65577B] tabular-nums">
                      {branches.length}
                    </span>
                  </div>
                  <ul className="mt-2.5 space-y-1.5">
                    {branches.map((branch) => (
                      <li
                        key={branch.code}
                        className="flex items-center gap-2 text-xs text-[#14111D]"
                      >
                        <span className="inline-block w-9 shrink-0 rounded border border-[#DCD3EC] bg-white px-1 py-0.5 text-center font-mono text-xs font-bold text-[#330066]">
                          {branch.code}
                        </span>
                        <span>{branch.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </section>

        {/* Origin & Actions */}
        <section className="mt-8 flex flex-col justify-between gap-6 rounded-xl border border-[#DCD3EC] bg-white p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="max-w-[65ch]">
            <h2 className="font-display text-lg font-bold text-[#330066]">
              Academic Origin
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4B3D60]">
              UiTM STEP originated as a CSC264 and ISP250 student group project
              for StepUp! and continues to evolve as a dedicated peer-to-peer
              marketplace for verified UiTM students.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-3">
            <Button asChild className="rounded-full px-5 text-xs font-bold">
              <Link
                to="/marketplace"
                search={{ search: '', campus: 'all', tag: '', page: 1 }}
              >
                Explore Marketplace
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-full border-[#DCD3EC] px-5 text-xs font-semibold text-[#330066]"
            >
              <Link to="/faq">Read FAQ</Link>
            </Button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
