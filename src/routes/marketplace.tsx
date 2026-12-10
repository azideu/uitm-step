import { useForm } from '@tanstack/react-form'
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import {
  ChevronLeft,
  ChevronRight,
  Globe,
  Info,
  MapPin,
  RotateCcw,
  Search,
} from 'lucide-react'
import { z } from 'zod'
import { FlyerCard } from '../components/FlyerCard'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import { shortCampusName } from '../lib/uitm'
import { listGigs, listTags } from '../server/marketplace'

const marketplaceSearchSchema = z.object({
  search: z.string().optional(),
  campus: z.enum(['local', 'all']).optional().catch(undefined),
  tag: z.string().optional(),
  page: z.coerce.number().int().min(1).optional(),
})

export const Route = createFileRoute('/marketplace')({
  validateSearch: (search) => marketplaceSearchSchema.parse(search),
  loaderDeps: ({ search }) => ({
    search: search.search ?? '',
    campus: search.campus,
    tag: search.tag ?? '',
    page: search.page ?? 1,
  }),
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData({
        queryKey: ['gigs', deps],
        queryFn: () => listGigs({ data: deps }),
      }),
      context.queryClient.ensureQueryData({
        queryKey: ['tags'],
        queryFn: () => listTags(),
      }),
    ])
  },
  pendingComponent: MarketplacePending,
  component: MarketplacePage,
})

function MarketplacePending() {
  return (
    <div className="pinboard-surface min-h-screen text-[#14111D]">
      <div className="h-16 border-b border-[#4F1A85]/60 bg-[#330066]" />
      <main className="mx-auto max-w-[1344px] px-4 py-8 sm:px-6 lg:px-10">
        <div className="h-16 rounded-xl border border-[#E2DAEE] bg-white" />
        <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[340px] animate-pulse rounded-xl border border-[#E5DFEF] bg-white p-4"
            >
              <div className="aspect-[262/184] rounded-lg bg-[#EAE3F4]" />
              <div className="mt-4 h-5 w-32 rounded bg-[#EAE3F4]" />
              <div className="mt-3 h-6 w-3/4 rounded bg-[#EAE3F4]" />
              <div className="mt-2 h-4 w-full rounded bg-[#F2EFF7]" />
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}

function MarketplacePage() {
  const search = Route.useSearch()
  const normalizedSearch = {
    search: search.search ?? '',
    campus: search.campus,
    tag: search.tag ?? '',
    page: search.page ?? 1,
  }
  const navigate = useNavigate({ from: Route.fullPath })
  const queryClient = useQueryClient()
  const { currentUser } = Route.useRouteContext()

  const { data: listings } = useSuspenseQuery({
    queryKey: ['gigs', normalizedSearch],
    queryFn: () => listGigs({ data: normalizedSearch }),
  })
  const { data: tags } = useSuspenseQuery({
    queryKey: ['tags'],
    queryFn: () => listTags(),
  })

  const filterForm = useForm({
    defaultValues: {
      search: search.search || '',
      tag: search.tag || '',
    },
    onSubmit: async ({ value }) => {
      await navigate({
        search: (prev) => ({
          ...prev,
          search: value.search.trim(),
          tag: value.tag,
          page: 1,
        }),
      })
    },
  })

  const homeCampusLabel = currentUser
    ? shortCampusName(currentUser.campus)
    : null
  const isLocalActive = Boolean(
    currentUser && listings.effectiveCampusScope === 'local',
  )
  const isAllActive = !isLocalActive

  async function setCampusFilter(nextCampus: 'local' | 'all') {
    await navigate({
      search: (prev) => ({
        ...prev,
        campus: nextCampus,
        page: 1,
      }),
    })
  }

  async function setTagFilter(nextTag: string) {
    filterForm.setFieldValue('tag', nextTag)
    await navigate({
      search: (prev) => ({
        ...prev,
        tag: nextTag,
        page: 1,
      }),
    })
  }

  async function resetAllFilters() {
    filterForm.reset()
    await navigate({
      search: {
        search: '',
        campus: 'all',
        tag: '',
        page: 1,
      },
    })
  }

  function goToPage(nextPage: number) {
    const targetParams = { ...normalizedSearch, page: nextPage }
    void queryClient.prefetchQuery({
      queryKey: ['gigs', targetParams],
      queryFn: () => listGigs({ data: targetParams }),
    })
    void navigate({
      search: (prev) => ({
        ...prev,
        page: nextPage,
      }),
    })
  }

  const scopeSummary = isLocalActive
    ? `at ${homeCampusLabel}`
    : 'across all 34 UiTM campuses'

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />

      <main className="mx-auto w-full max-w-[1344px] flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#330066] sm:text-4xl">
              Student Marketplace
            </h1>
            <p className="mt-1.5 text-sm text-[#4B3D60]">
              <span className="font-mono font-bold text-[#330066] tabular-nums">
                {listings.total}
              </span>{' '}
              verified listings {scopeSummary}
              {search.tag ? ` · tagged ${search.tag}` : ''}
              {search.search ? ` · matching "${search.search}"` : ''}
            </p>
          </div>
        </div>

        {/* Operate-mode filter bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void filterForm.handleSubmit()
          }}
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2DAEE] bg-white p-3 shadow-[0_6px_20px_-8px_rgba(51,0,102,0.1)]"
        >
          <div className="flex min-w-[220px] flex-1 items-center gap-2 sm:flex-initial sm:basis-[340px]">
            <filterForm.Field name="search">
              {(field) => (
                <div className="relative flex-1">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#65577B]"
                  />
                  <input
                    type="search"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder="Search title, skill, or course..."
                    className="h-10 w-full rounded-lg border border-[#E2DAEE] bg-[#FAF9FC] pr-3 pl-9 text-[13.5px] text-[#14111D] placeholder-[#65577B] focus:border-[#330066] focus:bg-white focus:outline-none"
                  />
                </div>
              )}
            </filterForm.Field>
            <button
              type="submit"
              className="h-10 cursor-pointer rounded-lg bg-[#330066] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#24004A]"
            >
              Search
            </button>
          </div>

          <div
            role="group"
            aria-label="Campus scope toggle"
            className="inline-flex rounded-lg border border-[#E2DAEE] bg-[#F2EFF7] p-0.5"
          >
            {currentUser ? (
              <>
                <button
                  type="button"
                  onClick={() => void setCampusFilter('local')}
                  aria-pressed={isLocalActive}
                  title="Show listings at your campus"
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    isLocalActive
                      ? 'bg-[#330066] text-white'
                      : 'text-[#4B3D60] hover:text-[#330066]'
                  }`}
                >
                  <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
                  Your Campus: {homeCampusLabel}
                </button>
                <button
                  type="button"
                  onClick={() => void setCampusFilter('all')}
                  aria-pressed={isAllActive}
                  title="Show listings across all 34 UiTM campuses"
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    isAllActive
                      ? 'bg-[#330066] text-white'
                      : 'text-[#4B3D60] hover:text-[#330066]'
                  }`}
                >
                  <Globe aria-hidden="true" className="h-3.5 w-3.5" />
                  All Campuses
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  title="Sign in with your @student.uitm.edu.my account to filter listings at your campus"
                  className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold text-[#4B3D60] transition-colors hover:text-[#330066]"
                >
                  <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
                  Your Campus (Sign in)
                </Link>
                <button
                  type="button"
                  aria-pressed={true}
                  title="Showing listings across all 34 UiTM campuses"
                  className="inline-flex cursor-default items-center gap-1.5 rounded-md bg-[#330066] px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  <Globe aria-hidden="true" className="h-3.5 w-3.5" />
                  All Campuses
                </button>
              </>
            )}
          </div>

          <div
            role="group"
            aria-label="Skill tags"
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => void setTagFilter('')}
              aria-pressed={!search.tag}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                !search.tag
                  ? 'border-[#330066] bg-[#330066] text-white'
                  : 'border-[#E2DAEE] bg-white text-[#1B112B] hover:border-[#330066]'
              }`}
            >
              All
            </button>
            {tags.map((t) => {
              const active = search.tag === t.name
              return (
                <button
                  key={t.tagId}
                  type="button"
                  onClick={() => void setTagFilter(active ? '' : t.name)}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#330066] bg-[#330066] text-white'
                      : 'border-[#E2DAEE] bg-white text-[#1B112B] hover:border-[#330066]'
                  }`}
                >
                  {t.name}{' '}
                  <span
                    className={`font-mono text-[10px] ${
                      active ? 'text-[#FFD700]' : 'text-[#65577B]'
                    }`}
                  >
                    {t.gigCount}
                  </span>
                </button>
              )
            })}
          </div>
        </form>

        {listings.didFallbackToAll && (
          <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-[#B89200]/40 bg-[#FFFBE8] px-4 py-2.5 text-xs font-medium text-[#330066]">
            <Info className="h-4 w-4 shrink-0 text-[#8A6D00]" />
            <span>
              No active listings in {listings.userCampusShort} matched yet —
              switched to All Campuses automatically.
            </span>
          </div>
        )}

        {listings.items.length === 0 ? (
          <div className="flyer-paper mx-auto mt-10 max-w-xl p-10 text-center">
            <span aria-hidden="true" className="tape-pin-left" />
            <span aria-hidden="true" className="tape-pin-right" />
            <h2 className="font-display text-2xl font-bold text-[#330066]">
              No matching student gigs found
            </h2>
            <p className="mt-2 text-sm text-[#4B3D60]">
              Try clearing your search keyword, picking a different tag, or
              switching to All Campuses.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => void resetAllFilters()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#330066] px-5 py-2.5 text-xs font-semibold text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset All Filters
              </button>
              <Link
                to="/register"
                className="rounded-full border border-[#330066] bg-white px-5 py-2.5 text-xs font-semibold text-[#330066]"
              >
                Offer This Skill
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="pinboard-settle mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {listings.items.map((gig) => (
                <FlyerCard
                  key={gig.gigId}
                  gig={gig}
                  headingLevel="h2"
                  userCampus={currentUser?.campus ?? null}
                />
              ))}
            </div>

            {listings.totalPages > 1 && (
              <nav
                aria-label="Marketplace pagination"
                className="mt-10 flex flex-wrap items-center justify-center gap-2"
              >
                <button
                  type="button"
                  disabled={listings.page <= 1}
                  onClick={() => goToPage(listings.page - 1)}
                  className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-[#E2DAEE] bg-white px-3 text-xs font-semibold text-[#330066] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>

                {Array.from({ length: listings.totalPages }).map((_, idx) => {
                  const p = idx + 1
                  const current = p === listings.page
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => goToPage(p)}
                      aria-current={current ? 'page' : undefined}
                      className={`h-9 min-w-[36px] cursor-pointer rounded-lg border px-3 font-mono text-xs font-bold tabular-nums transition-colors ${
                        current
                          ? 'border-[#330066] bg-[#330066] text-white'
                          : 'border-[#E2DAEE] bg-white text-[#1B112B] hover:border-[#330066]'
                      }`}
                    >
                      {p}
                    </button>
                  )
                })}

                <button
                  type="button"
                  disabled={listings.page >= listings.totalPages}
                  onClick={() => goToPage(listings.page + 1)}
                  className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-[#E2DAEE] bg-white px-3 text-xs font-semibold text-[#330066] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </nav>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}
