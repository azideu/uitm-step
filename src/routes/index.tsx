import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Search,
  ShieldCheck,
} from 'lucide-react'
import { useState } from 'react'
import { FlyerCard } from '../components/FlyerCard'
import { Footer } from '../components/Footer'
import { HeroSection } from '../components/HeroSection'
import { Navbar } from '../components/Navbar'
import { CAMPUS_STATES, shortCampusName } from '../lib/uitm'
import {
  getCampusDirectory,
  getFeaturedGigs,
  listGigs,
  listTags,
} from '../server/marketplace'

export const Route = createFileRoute('/')({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData({
        queryKey: ['featured-gigs'],
        queryFn: () => getFeaturedGigs(),
      }),
      context.queryClient.ensureQueryData({
        queryKey: ['tags'],
        queryFn: () => listTags(),
      }),
      context.queryClient.ensureQueryData({
        queryKey: ['campus-directory'],
        queryFn: () => getCampusDirectory(),
      }),
    ])
  },
  component: LandingPage,
})

const ORDER_STAGES = [
  {
    badge: 'STAGE 01 · PENDING',
    title: 'Verify & Place Order',
    body: 'Sign in with a 10-digit @student.uitm.edu.my email, compare peers locally or nationwide, and open an order.',
  },
  {
    badge: 'STAGE 02 · PAID',
    title: 'Confirm RM Settlement',
    body: 'Record payment in MYR and receive a traceable STEP-TXN reference number tied directly to your order.',
  },
  {
    badge: 'STAGE 03 · DELIVERED',
    title: 'On-Platform Handover',
    body: 'Coordinate digital files or campus meetups inside UiTM STEP chat with built-in off-platform safety warnings.',
  },
  {
    badge: 'STAGE 04 · COMPLETE',
    title: 'Approve & Review',
    body: 'Mark delivery complete once work matches the brief and leave a verified 1–5 star rating for your peer.',
  },
]

const HIGHLIGHT_CAMPUS_CODES = [
  'SHA',
  'PAL',
  'PPD',
  'SIK',
  'TPH',
  'MCH',
  'JGK',
  'ALG',
  'SGM',
  'PPH',
  'SPT',
  'ARA',
  'SMR',
  'KKN',
]

function LandingPage() {
  const { currentUser } = Route.useRouteContext()
  const navigate = useNavigate()

  const { data: featuredGigs } = useSuspenseQuery({
    queryKey: ['featured-gigs'],
    queryFn: () => getFeaturedGigs(),
  })
  const { data: tags } = useSuspenseQuery({
    queryKey: ['tags'],
    queryFn: () => listTags(),
  })
  const { data: campusDirectory } = useSuspenseQuery({
    queryKey: ['campus-directory'],
    queryFn: () => getCampusDirectory(),
  })

  const homeCampusLabel = currentUser
    ? shortCampusName(currentUser.campus)
    : 'Shah Alam'

  const [searchTerm, setSearchTerm] = useState('')
  const [campusScope, setCampusScope] = useState<'local' | 'all'>('all')
  const [selectedTag, setSelectedTag] = useState('')
  const [showAllBranches, setShowAllBranches] = useState(false)

  const isFiltered =
    searchTerm.trim() !== '' || campusScope === 'local' || selectedTag !== ''

  const liveFilterParams = {
    search: searchTerm.trim(),
    campus: campusScope === 'local' ? homeCampusLabel : 'all',
    tag: selectedTag,
    page: 1,
    limit: 4,
  }

  const { data: filteredResult, isFetching } = useQuery({
    queryKey: ['landing-live-gigs', liveFilterParams],
    queryFn: () => listGigs({ data: liveFilterParams }),
    enabled: isFiltered,
    placeholderData: (prev) => prev,
  })

  const visibleGigs = isFiltered
    ? (filteredResult?.items ?? featuredGigs)
    : featuredGigs

  const quickCampuses = campusDirectory.filter((c) =>
    HIGHLIGHT_CAMPUS_CODES.includes(c.code),
  )

  function resetFilters() {
    setSearchTerm('')
    setCampusScope('all')
    setSelectedTag('')
  }

  function handlePinboardSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    void navigate({
      to: '/marketplace',
      search: {
        search: searchTerm.trim(),
        campus: campusScope === 'local' ? homeCampusLabel : 'all',
        tag: selectedTag,
        page: 1,
      },
    })
  }

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />

      <main className="flex-1">
        {/* 1. Split Hero Section */}
        <HeroSection showcaseGigs={featuredGigs} tags={tags} />

        {/* 2. Browse All 34 Campuses Strip */}
        <section
          aria-label="Browse All 34 Campuses"
          className="border-b border-[#E5DFEF] bg-white"
        >
          <div className="mx-auto max-w-[1344px] px-4 py-4 sm:px-6 lg:px-10">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-[15px] font-bold text-[#14111D]">
                Browse All 34 Campuses
              </h2>
              <button
                type="button"
                onClick={() => setShowAllBranches((v) => !v)}
                aria-expanded={showAllBranches}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-xs font-bold text-[#330066] hover:underline"
              >
                {showAllBranches ? 'Hide state index' : 'All branches by state'}
                {showAllBranches ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {quickCampuses.map((c) => (
                <Link
                  key={c.code}
                  to="/marketplace"
                  search={{
                    search: '',
                    campus: c.label,
                    tag: '',
                    page: 1,
                  }}
                  className="rounded border border-[#E2DAEE] bg-[#FAF9FC] px-2.5 py-1 text-[12px] font-medium text-[#1B112B] transition-colors hover:border-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
                >
                  {c.label}
                </Link>
              ))}
            </div>

            {showAllBranches && (
              <div className="mt-5 grid gap-4 border-t border-[#E5DFEF] pt-5 sm:grid-cols-2 lg:grid-cols-4">
                {CAMPUS_STATES.map((state) => {
                  const branches = campusDirectory.filter(
                    (b) => b.state === state,
                  )
                  return (
                    <div key={state}>
                      <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#330066]">
                        {state}
                      </div>
                      <ul className="mt-2 space-y-1">
                        {branches.map((branch) => (
                          <li key={branch.code}>
                            <Link
                              to="/marketplace"
                              search={{
                                search: '',
                                campus: branch.label,
                                tag: '',
                                page: 1,
                              }}
                              className="flex items-center justify-between rounded px-2 py-1 text-xs text-[#1B112B] transition-colors hover:bg-[#F2EFF7] hover:text-[#330066]"
                            >
                              <span>{branch.label}</span>
                              <span className="font-mono text-[11px] text-[#65577B] tabular-nums">
                                {branch.code} · {branch.gigCount}
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        {/* 3. Live Filterable 4-Column Faculty Pinboard Wall */}
        <section className="mx-auto max-w-[1344px] px-4 pt-12 pb-6 sm:px-6 lg:px-10">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#330066] sm:text-3xl">
                Featured Campus Pinboard
              </h2>
              <p className="mt-1 text-sm text-[#4B3D60]">
                Filter live across your campus or all 34 UiTM branches before
                opening the full directory.
              </p>
            </div>
            <Link
              to="/marketplace"
              search={{ search: '', campus: undefined, tag: '', page: 1 }}
              className="inline-flex items-center gap-1.5 self-start text-xs font-bold text-[#330066] underline decoration-[#B89200] decoration-2 underline-offset-4 sm:self-auto"
            >
              View all listings
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <form
            onSubmit={handlePinboardSearchSubmit}
            className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2DAEE] bg-white p-2.5 shadow-[0_6px_20px_-8px_rgba(51,0,102,0.1)]"
          >
            <div className="flex min-w-[220px] flex-1 items-center gap-3 sm:flex-initial sm:basis-[340px]">
              <label htmlFor="landing-search" className="sr-only">
                Search student services
              </label>
              <div className="relative flex-1">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#65577B]"
                />
                <input
                  id="landing-search"
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search student services..."
                  className="h-10 w-full rounded-lg border border-[#E2DAEE] bg-[#FAF9FC] pr-3 pl-9 text-[13.5px] text-[#14111D] placeholder-[#65577B] transition-colors focus:border-[#330066] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div
              role="group"
              aria-label="Campus scope filter"
              className="inline-flex rounded-lg border border-[#E2DAEE] bg-[#F2EFF7] p-0.5"
            >
              <button
                type="button"
                onClick={() => setCampusScope('local')}
                aria-pressed={campusScope === 'local'}
                className={`cursor-pointer rounded-md px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                  campusScope === 'local'
                    ? 'bg-[#330066] text-white'
                    : 'text-[#4B3D60] hover:text-[#330066]'
                }`}
              >
                My Campus: {homeCampusLabel}
              </button>
              <button
                type="button"
                onClick={() => setCampusScope('all')}
                aria-pressed={campusScope === 'all'}
                className={`cursor-pointer rounded-md px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                  campusScope === 'all'
                    ? 'bg-[#330066] text-white'
                    : 'text-[#4B3D60] hover:text-[#330066]'
                }`}
              >
                All 34 Campuses
              </button>
            </div>

            <div
              role="group"
              aria-label="Skill category tags"
              className="flex flex-wrap items-center gap-1.5"
            >
              {tags.map((t) => {
                const active = selectedTag === t.name
                return (
                  <button
                    key={t.tagId}
                    type="button"
                    onClick={() =>
                      setSelectedTag((prev) => (prev === t.name ? '' : t.name))
                    }
                    aria-pressed={active}
                    className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                      active
                        ? 'border-[#330066] bg-[#330066] text-white'
                        : 'border-[#E2DAEE] bg-white text-[#1B112B] hover:border-[#330066] hover:text-[#330066]'
                    }`}
                  >
                    {t.name}
                  </button>
                )
              })}
            </div>
          </form>

          <div
            id="pinboard-wall"
            key={`${campusScope}-${selectedTag}`}
            className="pinboard-settle mt-7"
          >
            {visibleGigs.length === 0 ? (
              <div className="flyer-paper mx-auto max-w-xl p-8 text-center">
                <span aria-hidden="true" className="tape-pin-left" />
                <span aria-hidden="true" className="tape-pin-right" />
                <p className="font-display text-xl font-bold text-[#330066]">
                  No pinned flyers match this filter yet
                </p>
                <p className="mt-2 text-sm text-[#4B3D60]">
                  Switch back to All 34 Campuses or clear your keyword filter to
                  browse every verified UiTM student listing.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="cursor-pointer rounded-full bg-[#330066] px-5 py-2 text-xs font-semibold text-white"
                  >
                    Reset Pinboard Filters
                  </button>
                  <Link
                    to="/marketplace"
                    search={{ search: '', campus: 'all', tag: '', page: 1 }}
                    className="rounded-full border border-[#330066] bg-white px-5 py-2 text-xs font-semibold text-[#330066]"
                  >
                    Open Full Marketplace
                  </Link>
                </div>
              </div>
            ) : (
              <div
                className={`grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-6 lg:grid-cols-4 ${
                  isFetching ? 'opacity-80 transition-opacity' : ''
                }`}
              >
                {visibleGigs.map((gig, idx) => (
                  <div
                    key={gig.gigId}
                    className={idx % 2 === 1 ? 'lg:mt-2' : 'lg:mt-0'}
                  >
                    <FlyerCard gig={gig} />
                  </div>
                ))}
              </div>
            )}

            {isFiltered && filteredResult && filteredResult.total > 4 && (
              <div className="mt-5 flex justify-end">
                <Link
                  to="/marketplace"
                  search={{
                    search: searchTerm.trim(),
                    campus: campusScope === 'local' ? homeCampusLabel : 'all',
                    tag: selectedTag,
                    page: 1,
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#330066] underline decoration-[#B89200] decoration-2 underline-offset-4"
                >
                  View all {filteredResult.total} matching listings in
                  Marketplace
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* 4. Below-the-fold: 4-Stage On-Platform Order Workflow */}
        <section className="mx-auto max-w-[1344px] px-4 py-14 sm:px-6 lg:px-10">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#330066] sm:text-3xl">
                On-Platform Order Workflow
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#4B3D60]">
                Every hire stays inside UiTM STEP from verified student sign-in
                through delivery and review — priced in MYR (RM) with clear
                accountability at each step.
              </p>
            </div>
            <Link
              to="/marketplace"
              search={{ search: '', campus: undefined, tag: '', page: 1 }}
              className="inline-flex items-center gap-2 self-start rounded-full bg-[#330066] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#24004A]"
            >
              Browse Full Marketplace
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flyer-paper mt-8 overflow-hidden">
            <div className="grid divide-y divide-[#E5DFEF] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
              {ORDER_STAGES.map((stage, idx) => (
                <div
                  key={stage.badge}
                  className={`flex flex-col justify-between p-6 ${
                    idx >= 2 ? 'sm:border-t sm:border-[#E5DFEF] lg:border-t-0' : ''
                  }`}
                >
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#14111D]">
                      {stage.title}
                    </h3>
                    <p className="mt-2 text-[13px] leading-relaxed text-[#4B3D60]">
                      {stage.body}
                    </p>
                  </div>
                  <div className="mt-5 border-t border-dashed border-[#D7CDE6] pt-3 font-mono text-[11px] font-bold tracking-wider text-[#330066]">
                    {stage.badge}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Honest student verification callout */}
          <div className="mt-10 flex flex-col justify-between gap-6 rounded-xl border border-[#E2DAEE] bg-white p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F2EFF7] text-[#330066]">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#330066]">
                  Built exclusively for verified UiTM students
                </h2>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#4B3D60]">
                  Every buyer and seller account requires a 10-digit{' '}
                  <span className="font-mono font-semibold text-[#330066]">
                    @student.uitm.edu.my
                  </span>{' '}
                  email. Offer your own skills from your campus or hire peers
                  across Malaysia from one dual-role workspace.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-3">
              <Link
                to="/register"
                className="rounded-full bg-[#FFD700] px-5 py-2.5 text-xs font-bold text-[#330066] transition-colors hover:bg-[#F0C800]"
              >
                Verify Student Email
              </Link>
              <Link
                to="/guides"
                className="rounded-full border border-[#330066] bg-white px-5 py-2.5 text-xs font-semibold text-[#330066] transition-colors hover:bg-[#F2EFF7]"
              >
                Read Student Guides
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
