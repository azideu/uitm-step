import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import {
  ArrowRight,
  BadgeDollarSign,
  Globe,
  MapPin,
  Search,
  ShieldCheck,
  Star,
  Users,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FlyerCard } from '../components/FlyerCard'
import { Footer } from '../components/Footer'
import { HeroSection } from '../components/HeroSection'
import { Navbar } from '../components/Navbar'
import { shortCampusName } from '../lib/uitm'
import {
  getFeaturedGigs,
  listGigs,
  listRecentReviews,
  listTags,
  type RecentReviewItem,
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
        queryKey: ['recent-reviews'],
        queryFn: () => listRecentReviews(),
      }),
    ])
  },
  component: LandingPage,
})

const POPULAR_SERVICES = [
  {
    tag: 'Design',
    title: 'Logo Design',
    subtitle: 'Build your brand',
    image: '/images/cat_design.jpg',
  },
  {
    tag: 'Programming',
    title: 'Website Dev',
    subtitle: 'Custom web apps',
    image: '/images/cat_programming.jpg',
  },
  {
    tag: 'Writing',
    title: 'Proofreading',
    subtitle: 'Ace your assignments',
    image: '/images/cat_writing.jpg',
  },
  {
    tag: 'Video',
    title: 'Video Editing',
    subtitle: 'Share your story',
    image: '/images/cat_video.jpg',
  },
] as const

const VALUE_PROPS = [
  {
    title: 'The best for every budget',
    body: 'Find student talent at transparent, fixed MYR (RM) rates agreed upfront before work starts.',
    Icon: BadgeDollarSign,
  },
  {
    title: 'Quality work done quickly',
    body: 'Need help before a tight deadline? Connect with peers at your campus or across all 34 UiTM branches.',
    Icon: Zap,
  },
  {
    title: 'Protected and secure',
    body: 'Built exclusively for verified UiTM students using 10-digit @student.uitm.edu.my accounts.',
    Icon: ShieldCheck,
  },
  {
    title: 'Support your peers',
    body: "Every hire directly funds a fellow UiTM student's education and builds their real portfolio.",
    Icon: Users,
  },
] as const

const AVATAR_TONES = ['bg-[#330066]', 'bg-[#0B5E48]', 'bg-[#4F1A85]'] as const

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return (parts[0]?.slice(0, 2) || 'US').toUpperCase()
}

function ReviewMarqueeCard({
  review,
  duplicate = false,
}: {
  review: RecentReviewItem
  duplicate?: boolean
}) {
  const avatarTone = AVATAR_TONES[Math.abs(review.buyerId) % AVATAR_TONES.length]
  return (
    <article className="flex w-[320px] shrink-0 flex-col justify-between rounded-xl border border-[#E5DFEF] bg-[#FAF9FC] p-6 sm:w-[360px]">
      <div>
        <div className="flex items-center justify-between gap-3">
          <div
            className="flex items-center gap-0.5"
            aria-label={`Rated ${review.rating} out of 5`}
          >
            {Array.from({ length: 5 }).map((_, idx) => (
              <Star
                key={idx}
                aria-hidden="true"
                className={
                  idx < review.rating
                    ? 'h-4 w-4 fill-[#D99B00] text-[#D99B00]'
                    : 'h-4 w-4 text-[#DCD3EC]'
                }
              />
            ))}
          </div>
          <Link
            to="/gigs/$gigId"
            params={{ gigId: String(review.gigId) }}
            tabIndex={duplicate ? -1 : undefined}
            className="max-w-[175px] truncate font-mono text-xs font-semibold text-[#330066] hover:underline"
          >
            {review.gigTitle}
          </Link>
        </div>

        <blockquote className="mt-4 text-sm leading-relaxed text-[#1B112B]">
          “{review.reviewText}”
        </blockquote>
      </div>

      <div className="mt-5 flex items-center gap-3 border-t border-[#E5DFEF] pt-4">
        <Avatar className="h-9 w-9 after:border-transparent">
          <AvatarFallback
            className={`font-brand text-xs font-bold text-white ${avatarTone}`}
          >
            {getInitials(review.buyerName)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <div className="truncate text-sm font-bold text-[#14111D]">
            {review.buyerName}
          </div>
          <div className="truncate text-xs text-[#4B3D60]">
            UiTM {review.buyerCampusShort}
          </div>
        </div>
      </div>
    </article>
  )
}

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
  const { data: recentReviews } = useSuspenseQuery({
    queryKey: ['recent-reviews'],
    queryFn: () => listRecentReviews(),
  })

  const homeCampusLabel = currentUser
    ? shortCampusName(currentUser.campus)
    : null

  const [searchTerm, setSearchTerm] = useState('')
  const [campusScope, setCampusScope] = useState<'local' | 'all'>('all')
  const [selectedTag, setSelectedTag] = useState('')

  const effectiveScope: 'local' | 'all' = currentUser ? campusScope : 'all'
  const isFiltered =
    searchTerm.trim() !== '' || effectiveScope === 'local' || selectedTag !== ''

  const liveFilterParams = {
    search: searchTerm.trim(),
    campus: effectiveScope,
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
        campus: effectiveScope,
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

        {/* 2. Campus Scope Strip: Your Campus vs All Campuses */}
        <section
          aria-label="Campus discovery scope"
          className="border-b border-[#E5DFEF] bg-white"
        >
          <div className="mx-auto flex max-w-[1344px] flex-col justify-between gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:gap-8 lg:px-10">
            <div className="grid flex-1 gap-4 sm:grid-cols-2 lg:gap-8">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F2EFF7] text-[#330066]">
                  <MapPin aria-hidden="true" className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-bold text-[#14111D]">
                    Your Campus
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#4B3D60]">
                    Filter strictly to your own UiTM campus for in-person
                    tutoring, shoots, printing, and campus handovers.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F2EFF7] text-[#330066]">
                  <Globe aria-hidden="true" className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-bold text-[#14111D]">
                    All Campuses
                  </h2>
                  <p className="mt-0.5 text-pretty text-xs leading-relaxed text-[#4B3D60]">
                    Browse peers across all 34 UiTM campuses for coding, design,
                    editing, and online deliverables.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center">
              {currentUser ? (
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-full border-[#330066] bg-[#FAF9FC] px-4 text-xs font-bold text-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
                >
                  <Link
                    to="/marketplace"
                    search={{ search: '', campus: 'local', tag: '', page: 1 }}
                  >
                    Filter {homeCampusLabel}
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              ) : (
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-full border-[#330066] bg-[#FAF9FC] px-4 text-xs font-bold text-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
                >
                  <Link to="/login">
                    Sign in for Your Campus
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </section>

        {/* 3. Live Filterable 4-Column Faculty Pinboard Wall */}
        <section className="mx-auto max-w-[1344px] px-4 pt-12 pb-6 sm:px-6 lg:px-10">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#330066] sm:text-3xl">
                Featured Campus Pinboard
              </h2>
              <p className="mt-1 text-pretty text-sm text-[#4B3D60]">
                Switch between your campus or all 34 UiTM campuses.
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
                <Input
                  id="landing-search"
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search student services..."
                  className="h-10 border-[#E2DAEE] bg-[#FAF9FC] pr-3 pl-9 text-[13.5px] text-[#14111D] placeholder:text-[#65577B] focus-visible:bg-white"
                />
              </div>
            </div>

            <div
              role="group"
              aria-label="Campus scope filter"
              className="inline-flex rounded-lg border border-[#E2DAEE] bg-[#F2EFF7] p-0.5"
            >
              {currentUser ? (
                <>
                  <button
                    type="button"
                    onClick={() => setCampusScope('local')}
                    aria-pressed={effectiveScope === 'local'}
                    title="Show listings at your campus"
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                      effectiveScope === 'local'
                        ? 'bg-[#330066] text-white'
                        : 'text-[#4B3D60] hover:text-[#330066]'
                    }`}
                  >
                    <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
                    Your Campus: {homeCampusLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCampusScope('all')}
                    aria-pressed={effectiveScope === 'all'}
                    title="Show listings across all 34 UiTM campuses"
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                      effectiveScope === 'all'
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
                    className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-[12.5px] font-semibold text-[#4B3D60] transition-colors hover:text-[#330066]"
                  >
                    <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
                    Your Campus (Sign in)
                  </Link>
                  <button
                    type="button"
                    aria-pressed={true}
                    title="Showing listings across all 34 UiTM campuses"
                    className="inline-flex cursor-default items-center gap-1.5 rounded-md bg-[#330066] px-3.5 py-1.5 text-[12.5px] font-semibold text-white"
                  >
                    <Globe aria-hidden="true" className="h-3.5 w-3.5" />
                    All Campuses
                  </button>
                </>
              )}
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
            key={`${effectiveScope}-${selectedTag}`}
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
                  Switch back to All Campuses or clear your keyword filter to
                  browse every verified UiTM student listing.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <Button
                    type="button"
                    onClick={resetFilters}
                    className="h-9 rounded-full px-5 text-xs font-semibold"
                  >
                    Reset Pinboard Filters
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="h-9 rounded-full border-[#330066] bg-white px-5 text-xs font-semibold text-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
                  >
                    <Link
                      to="/marketplace"
                      search={{ search: '', campus: 'all', tag: '', page: 1 }}
                    >
                      Open Full Marketplace
                    </Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 ${
                  isFetching ? 'opacity-80 transition-opacity' : ''
                }`}
              >
                {visibleGigs.map((gig, idx) => (
                  <div
                    key={gig.gigId}
                    className={idx % 2 === 1 ? 'lg:mt-2' : 'lg:mt-0'}
                  >
                    <FlyerCard
                      gig={gig}
                      headingLevel="h3"
                      userCampus={currentUser?.campus ?? null}
                    />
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
                    campus: effectiveScope,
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

        {/* 4. Popular Services (Photographic Category Grid) */}
        <section className="border-y border-[#E5DFEF] bg-white py-16">
          <div className="mx-auto max-w-[1344px] px-4 sm:px-6 lg:px-10">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#330066] sm:text-3xl">
                  Popular Services
                </h2>
                <p className="mt-1 text-sm text-[#4B3D60]">
                  Jump straight into the most requested skills across UiTM campuses.
                </p>
              </div>
              <Link
                to="/marketplace"
                search={{ search: '', campus: undefined, tag: '', page: 1 }}
                className="inline-flex items-center gap-1.5 self-start text-xs font-bold text-[#330066] underline decoration-[#B89200] decoration-2 underline-offset-4 sm:self-auto"
              >
                Browse all categories
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {POPULAR_SERVICES.map((svc) => (
                <Link
                  key={svc.tag}
                  to="/marketplace"
                  search={{
                    search: '',
                    campus: undefined,
                    tag: svc.tag,
                    page: 1,
                  }}
                  className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-[#E5DFEF] bg-[#330066] sm:aspect-[4/5]"
                >
                  <img
                    src={svc.image}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#14111D]/88 via-[#14111D]/35 to-transparent"
                  />
                  <div className="absolute right-5 bottom-5 left-5">
                    <h3 className="font-display text-2xl leading-tight font-bold text-white">
                      {svc.title}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-[#FFE875]">
                      {svc.subtitle}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Why Choose UiTM STEP? */}
        <section className="mx-auto max-w-[1344px] px-4 py-16 sm:px-6 lg:px-10">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#330066] sm:text-3xl">
                Why Choose UiTM STEP?
              </h2>
              <p className="mt-1 text-sm text-[#4B3D60]">
                Peer-to-peer collaboration tailored around Malaysian university life.
              </p>
            </div>
            <Link
              to="/how-it-works"
              className="inline-flex items-center gap-1.5 self-start text-xs font-bold text-[#330066] underline decoration-[#B89200] decoration-2 underline-offset-4 sm:self-auto"
            >
              See how orders work
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flyer-paper mt-8 overflow-hidden">
            <div className="grid divide-y divide-[#E5DFEF] md:grid-cols-2 md:divide-y-0">
              {VALUE_PROPS.map((item, idx) => {
                const Icon = item.Icon
                return (
                  <div
                    key={item.title}
                    className={`flex items-start gap-4 p-6 sm:p-8 ${
                      idx % 2 === 0 ? 'md:border-r md:border-[#E5DFEF]' : ''
                    } ${idx < 2 ? 'md:border-b md:border-[#E5DFEF]' : ''}`}
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F2EFF7] text-[#330066]">
                      <Icon aria-hidden="true" className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#14111D]">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#4B3D60]">
                        {item.body}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* 6. What Students Love About STEP (PostgreSQL Review Marquee) */}
        {recentReviews.length > 0 && (
          <section className="relative overflow-hidden border-y border-[#E5DFEF] bg-white py-16">
            <div className="mx-auto max-w-[1344px] px-4 text-center sm:px-6 lg:px-10">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#330066] sm:text-3xl">
                What Students Love About STEP
              </h2>
              <p className="mx-auto mt-2 max-w-2xl text-pretty text-sm text-[#4B3D60]">
                Real reviews from completed peer orders across UiTM campuses.
              </p>
            </div>

            <div className="review-marquee-viewport relative mt-10 overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 left-0 z-10 hidden w-20 bg-gradient-to-r from-white via-white/80 to-transparent sm:block"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 right-0 bottom-0 z-10 hidden w-20 bg-gradient-to-l from-white via-white/80 to-transparent sm:block"
              />

              <div className="review-marquee-track py-2 pl-4 sm:pl-6">
                <div className="flex shrink-0 gap-5 pr-5">
                  {recentReviews.map((review) => (
                    <ReviewMarqueeCard key={review.reviewId} review={review} />
                  ))}
                </div>
                <div
                  aria-hidden="true"
                  className="review-marquee-duplicate flex shrink-0 gap-5 pr-5"
                >
                  {recentReviews.map((review) => (
                    <ReviewMarqueeCard
                      key={`dup-${review.reviewId}`}
                      review={review}
                      duplicate
                    />
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 7. Guides to Help You Grow */}
        <section className="mx-auto max-w-[1344px] px-4 py-16 sm:px-6 lg:px-10">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#330066] sm:text-3xl">
                Guides to Help You Grow
              </h2>
              <p className="mt-1 text-sm text-[#4B3D60]">
                Practical student advice for building your portfolio, pricing
                your first gig, and balancing finals.
              </p>
            </div>
            <Link
              to="/guides"
              search={{ topic: undefined }}
              className="inline-flex items-center gap-1.5 self-start text-xs font-bold text-[#330066] underline decoration-[#B89200] decoration-2 underline-offset-4 sm:self-auto"
            >
              See all guides
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            <Link
              to="/guides/$slug"
              params={{ slug: 'portfolio' }}
              className="flyer-paper group flex flex-col overflow-hidden p-4"
            >
              <div className="aspect-[16/10] w-full overflow-hidden rounded-lg border border-[#ECE7F4] bg-[#F6F4FA]">
                <img
                  src="/images/guide_portfolio.jpg"
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
              </div>
              <h3 className="font-display mt-4 text-lg leading-snug font-bold text-balance text-[#14111D] transition-colors group-hover:text-[#330066]">
                How to build a freelance portfolio while studying
              </h3>
              <p className="mt-2 text-pretty text-sm leading-relaxed text-[#4B3D60]">
                Turn real university coursework into concise portfolio samples
                that peers can trust before hiring.
              </p>
            </Link>

            <Link
              to="/guides/$slug"
              params={{ slug: 'pricing' }}
              className="flyer-paper group flex flex-col overflow-hidden p-4"
            >
              <div className="flex aspect-[16/10] w-full items-center justify-center rounded-lg border border-[#E2DAEE] bg-[#F2EFF7] p-4">
                <div className="flex h-full w-full items-center justify-center rounded-lg bg-[#330066] p-2">
                  <div className="flex h-full w-full flex-col items-center justify-center rounded-md border border-[#E2DAEE] bg-white px-4 text-center">
                    <span className="font-display text-2xl font-bold text-[#330066]">
                      Pricing 101
                    </span>
                    <span className="mt-1 font-mono text-xs font-semibold text-[#4B3D60]">
                      Student Rate Guide
                    </span>
                  </div>
                </div>
              </div>
              <h3 className="font-display mt-4 text-lg leading-snug font-bold text-balance text-[#14111D] transition-colors group-hover:text-[#330066]">
                Pricing your first gig: A student&apos;s guide
              </h3>
              <p className="mt-2 text-pretty text-sm leading-relaxed text-[#4B3D60]">
                Anchor student-friendly rates clearly with explicit scope and
                revision limits upfront.
              </p>
            </Link>

            <Link
              to="/guides/$slug"
              params={{ slug: 'time' }}
              className="flyer-paper group flex flex-col overflow-hidden p-4"
            >
              <div className="aspect-[16/10] w-full overflow-hidden rounded-lg border border-[#ECE7F4] bg-[#F6F4FA]">
                <img
                  src="/images/guide_time.jpg"
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
              </div>
              <h3 className="font-display mt-4 text-lg leading-snug font-bold text-balance text-[#14111D] transition-colors group-hover:text-[#330066]">
                Time Management: Freelancing and Finals
              </h3>
              <p className="mt-2 text-pretty text-sm leading-relaxed text-[#4B3D60]">
                Pause listings during exam weeks and agree on realistic campus
                delivery windows inside on-platform chat.
              </p>
            </Link>
          </div>
        </section>

        {/* 8. Closing Royal Purple CTA Banner */}
        <section className="mx-auto max-w-[1344px] px-4 pt-2 pb-16 sm:px-6 lg:px-10">
          <div className="overflow-hidden rounded-2xl border border-[#4F1A85] bg-[#330066] px-6 py-12 text-center shadow-[0_18px_40px_-14px_rgba(51,0,102,0.35)] sm:px-12 sm:py-16">
            <h2 className="font-display text-3xl leading-tight font-bold tracking-tight text-white sm:text-5xl">
              Freelance services at your{' '}
              <span className="text-[#FFD700]">fingertips</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#E5DFEF] sm:text-base">
              Join verified UiTM students exchanging skills across all 34
              campuses in MYR (RM).
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              {currentUser ? (
                <Button
                  asChild
                  size="lg"
                  className="h-12 rounded-full bg-white px-7 text-sm font-bold text-[#330066] hover:bg-[#FAF8FD]"
                >
                  <Link
                    to="/marketplace"
                    search={{ search: '', campus: undefined, tag: '', page: 1 }}
                  >
                    Explore Marketplace
                  </Link>
                </Button>
              ) : (
                <Button
                  asChild
                  size="lg"
                  className="h-12 rounded-full bg-white px-7 text-sm font-bold text-[#330066] hover:bg-[#FAF8FD]"
                >
                  <Link to="/register">Join UiTM STEP</Link>
                </Button>
              )}
              <Button
                asChild
                variant="outline"
                size="lg"
                className="h-12 rounded-full border-white/40 bg-transparent px-6 text-sm font-semibold text-white hover:border-white hover:bg-white/10 hover:text-white"
              >
                <Link to="/how-it-works">See How It Works</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
