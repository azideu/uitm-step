import { useForm } from '@tanstack/react-form'
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Globe,
  Info,
  LayoutGrid,
  List,
  MapPin,
  RotateCcw,
  Search,
} from 'lucide-react'
import { useState } from 'react'
import { z } from 'zod'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { FlyerCard, FlyerListRow } from '../components/FlyerCard'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import { shortCampusName } from '../lib/uitm'
import {
  type GigSortOption,
  listGigs,
  listTags,
} from '../server/marketplace'

const marketplaceSearchSchema = z.object({
  search: z.string().optional(),
  campus: z.enum(['local', 'all']).optional().catch(undefined),
  tag: z.string().optional(),
  sort: z
    .enum(['newest', 'best_selling', 'highest_rated', 'price_asc', 'price_desc'])
    .optional()
    .catch(undefined),
  page: z.coerce.number().int().min(1).optional(),
})

export const Route = createFileRoute('/marketplace')({
  validateSearch: (search) => marketplaceSearchSchema.parse(search),
  loaderDeps: ({ search }) => ({
    search: search.search ?? '',
    campus: search.campus,
    tag: search.tag ?? '',
    sort: search.sort ?? ('newest' as GigSortOption),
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
        <Skeleton className="h-16 rounded-xl border border-[#E2DAEE] bg-white" />
        <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[340px] rounded-xl border border-[#E5DFEF] bg-white p-4"
            >
              <Skeleton className="aspect-[262/184] w-full rounded-lg bg-[#EAE3F4]" />
              <Skeleton className="mt-4 h-5 w-32 bg-[#EAE3F4]" />
              <Skeleton className="mt-3 h-6 w-3/4 bg-[#EAE3F4]" />
              <Skeleton className="mt-2 h-4 w-full bg-[#F2EFF7]" />
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}

function MarketplacePage() {
  const search = Route.useSearch()
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const normalizedSearch = {
    search: search.search ?? '',
    campus: search.campus,
    tag: search.tag ?? '',
    sort: search.sort ?? ('newest' as GigSortOption),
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

  async function setSortOption(nextSort: GigSortOption) {
    await navigate({
      search: (prev) => ({
        ...prev,
        sort: nextSort,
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
        sort: 'newest',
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
                  <Input
                    type="search"
                    aria-label="Search title, skill, or course"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder="Search title, skill, or course..."
                    className="h-10 border-[#E2DAEE] bg-[#FAF9FC] pr-3 pl-9 text-[13.5px] text-[#14111D] placeholder:text-[#65577B] focus-visible:bg-white"
                  />
                </div>
              )}
            </filterForm.Field>
            <Button
              type="submit"
              className="h-10 shrink-0 rounded-lg px-4 text-xs font-semibold"
            >
              Search
            </Button>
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
          <Alert className="mt-4 items-center border-[#B89200]/40 bg-[#FFFBE8] px-4 py-2.5 text-[#330066]">
            <Info className="h-4 w-4 shrink-0 text-[#8A6D00]" />
            <AlertDescription className="text-xs font-medium text-[#330066]">
              No active listings in {listings.userCampusShort} matched yet —
              switched to All Campuses automatically.
            </AlertDescription>
          </Alert>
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
              <Button
                type="button"
                onClick={() => void resetAllFilters()}
                className="h-9 rounded-full px-5 text-xs font-semibold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset All Filters
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-9 rounded-full border-[#330066] bg-white px-5 text-xs font-semibold text-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
              >
                <Link to="/register">Offer This Skill</Link>
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-xs font-semibold text-[#4B3D60] tabular-nums">
                Showing {listings.items.length} of {listings.total}{' '}
                {listings.total === 1 ? 'listing' : 'listings'}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <ArrowUpDown
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[#65577B]"
                  />
                  <Select
                    value={normalizedSearch.sort}
                    onValueChange={(val) =>
                      void setSortOption(val as GigSortOption)
                    }
                  >
                    <SelectTrigger
                      aria-label="Sort listings"
                      className="h-9 w-[185px] rounded-full border-[#DCD3EC] bg-white px-3.5 text-xs font-semibold text-[#1B112B]"
                    >
                      <SelectValue placeholder="Sort by" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="newest">Newest</SelectItem>
                      <SelectItem value="best_selling">Best Selling</SelectItem>
                      <SelectItem value="highest_rated">
                        Highest Rated
                      </SelectItem>
                      <SelectItem value="price_asc">
                        Price: Low to High
                      </SelectItem>
                      <SelectItem value="price_desc">
                        Price: High to Low
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div
                  role="group"
                  aria-label="Listing view mode"
                  className="inline-flex h-9 items-center rounded-full border border-[#DCD3EC] bg-white p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-pressed={viewMode === 'grid'}
                    aria-label="Grid view"
                    className={`inline-flex h-full cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                      viewMode === 'grid'
                        ? 'bg-[#330066] text-white'
                        : 'text-[#4B3D60] hover:text-[#330066]'
                    }`}
                  >
                    <LayoutGrid aria-hidden="true" className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Grid</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-pressed={viewMode === 'list'}
                    aria-label="List view"
                    className={`inline-flex h-full cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                      viewMode === 'list'
                        ? 'bg-[#330066] text-white'
                        : 'text-[#4B3D60] hover:text-[#330066]'
                    }`}
                  >
                    <List aria-hidden="true" className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">List</span>
                  </button>
                </div>
              </div>
            </div>

            {viewMode === 'grid' ? (
              <div className="pinboard-settle mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {listings.items.map((gig) => (
                  <FlyerCard
                    key={gig.gigId}
                    gig={gig}
                    headingLevel="h2"
                    userCampus={currentUser?.campus ?? null}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {listings.items.map((gig) => (
                  <FlyerListRow
                    key={gig.gigId}
                    gig={gig}
                    headingLevel="h2"
                    userCampus={currentUser?.campus ?? null}
                  />
                ))}
              </div>
            )}

            {listings.totalPages > 1 && (
              <nav
                aria-label="Marketplace pagination"
                className="mt-10 flex flex-wrap items-center justify-center gap-2"
              >
                <Button
                  type="button"
                  variant="outline"
                  disabled={listings.page <= 1}
                  onClick={() => goToPage(listings.page - 1)}
                  className="h-9 rounded-lg border-[#E2DAEE] bg-white px-3 text-xs font-semibold text-[#330066] hover:border-[#330066] hover:bg-[#FAF9FC] hover:text-[#330066]"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>

                {Array.from({ length: listings.totalPages }).map((_, idx) => {
                  const p = idx + 1
                  const current = p === listings.page
                  return (
                    <Button
                      key={p}
                      type="button"
                      variant={current ? 'default' : 'outline'}
                      onClick={() => goToPage(p)}
                      aria-current={current ? 'page' : undefined}
                      className={`h-9 min-w-[36px] rounded-lg px-3 font-mono text-xs font-bold tabular-nums ${
                        current
                          ? 'border-[#330066]'
                          : 'border-[#E2DAEE] bg-white text-[#1B112B] hover:border-[#330066] hover:bg-[#FAF9FC] hover:text-[#330066]'
                      }`}
                    >
                      {p}
                    </Button>
                  )
                })}

                <Button
                  type="button"
                  variant="outline"
                  disabled={listings.page >= listings.totalPages}
                  onClick={() => goToPage(listings.page + 1)}
                  className="h-9 rounded-lg border-[#E2DAEE] bg-white px-3 text-xs font-semibold text-[#330066] hover:border-[#330066] hover:bg-[#FAF9FC] hover:text-[#330066]"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </nav>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}
