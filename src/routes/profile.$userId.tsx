import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  ArrowUpDown,
  Calendar,
  Eye,
  Flag,
  Layers,
  LayoutGrid,
  List,
  MapPin,
  MessageSquare,
  Pencil,
  ShieldCheck,
  Star,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { FlyerCard, FlyerListRow } from '../components/FlyerCard'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import { ReportUserDialog } from '../components/ReportUserDialog'
import { getCurrentUser } from '../server/auth'
import type { GigSortOption } from '../server/marketplace'
import { getPublicProfile, type ProfileReviewItem } from '../server/profile'

export const Route = createFileRoute('/profile/$userId')({
  validateSearch: (search: Record<string, unknown>) => ({
    preview:
      search.preview === true ||
      search.preview === 'true' ||
      search.preview === '1'
        ? true
        : undefined,
  }),
  loader: async ({ params }) => {
    const parsedId = Number(params.userId)
    const [currentUser, profileResult] = await Promise.all([
      getCurrentUser(),
      Number.isInteger(parsedId) && parsedId > 0
        ? getPublicProfile({ data: { userId: parsedId } })
        : Promise.resolve({ status: 'not_found' as const }),
    ])
    return { currentUser, profileResult }
  },
  component: PublicProfilePage,
})

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return (parts[0]?.slice(0, 2) || 'US').toUpperCase()
}

function formatMonthYear(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-MY', { month: 'long', year: 'numeric' })
}

function formatReviewDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-MY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function ProfileReviewItems({
  items,
  view,
}: {
  items: ProfileReviewItem[]
  view: 'cards' | 'list'
}) {
  if (view === 'list') {
    return (
      <div className="divide-y divide-[#ECE7F4] rounded-xl border border-[#DCD3EC] bg-white">
        {items.map((rev) => (
          <div key={rev.reviewId} className="px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar size="sm" className="h-7 w-7 shrink-0 after:border-[#E2DAEE]">
                  {rev.buyerProfilePicture && (
                    <AvatarImage
                      src={rev.buyerProfilePicture}
                      alt={rev.buyerName}
                    />
                  )}
                  <AvatarFallback className="bg-[#330066] text-[10px] font-bold text-white">
                    {getInitials(rev.buyerName)}
                  </AvatarFallback>
                </Avatar>

                <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
                  <Link
                    to="/profile/$userId"
                    params={{ userId: String(rev.buyerId) }}
                    search={{ preview: undefined }}
                    className="font-bold text-[#14111D] hover:text-[#330066] hover:underline"
                  >
                    {rev.buyerName}
                  </Link>
                  <span aria-hidden="true" className="text-[#C7B9DF]">
                    ·
                  </span>
                  <span className="text-[#65577B]">{rev.buyerCampusShort}</span>
                  <span aria-hidden="true" className="text-[#C7B9DF]">
                    ·
                  </span>
                  <Link
                    to="/gigs/$gigId"
                    params={{ gigId: String(rev.gigId) }}
                    className="truncate font-semibold text-[#330066] hover:underline"
                  >
                    {rev.gigTitle}
                  </Link>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2.5">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star
                      key={i}
                      aria-hidden="true"
                      className={
                        i <= rev.rating
                          ? 'h-3 w-3 fill-[#D99B00] text-[#D99B00]'
                          : 'h-3 w-3 fill-[#E5DFEF] text-[#E5DFEF]'
                      }
                    />
                  ))}
                </div>
                <span className="font-mono text-xs text-[#65577B] tabular-nums">
                  {formatReviewDate(rev.createdAt)}
                </span>
              </div>
            </div>

            <p className="mt-1.5 pl-9 text-sm leading-snug text-[#4B3D60]">
              {rev.reviewText}
            </p>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {items.map((rev) => (
        <Card
          key={rev.reviewId}
          className="flex flex-col border border-[#DCD3EC] bg-white py-0 ring-0"
        >
          <CardContent className="flex flex-1 flex-col p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar size="default" className="shrink-0 after:border-[#E2DAEE]">
                  {rev.buyerProfilePicture && (
                    <AvatarImage
                      src={rev.buyerProfilePicture}
                      alt={rev.buyerName}
                    />
                  )}
                  <AvatarFallback className="bg-[#330066] text-xs font-bold text-white">
                    {getInitials(rev.buyerName)}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0">
                  <Link
                    to="/profile/$userId"
                    params={{ userId: String(rev.buyerId) }}
                    search={{ preview: undefined }}
                    className="block truncate text-sm font-bold text-[#14111D] hover:text-[#330066] hover:underline"
                  >
                    {rev.buyerName}
                  </Link>
                  <p className="truncate text-xs text-[#65577B]">
                    {rev.buyerCampusShort}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-0.5">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star
                      key={i}
                      aria-hidden="true"
                      className={
                        i <= rev.rating
                          ? 'h-3.5 w-3.5 fill-[#D99B00] text-[#D99B00]'
                          : 'h-3.5 w-3.5 fill-[#E5DFEF] text-[#E5DFEF]'
                      }
                    />
                  ))}
                </div>
                <span className="font-mono text-xs text-[#65577B] tabular-nums">
                  {formatReviewDate(rev.createdAt)}
                </span>
              </div>
            </div>

            <p className="mt-2.5 flex-1 whitespace-pre-wrap text-sm leading-relaxed text-[#4B3D60]">
              {rev.reviewText}
            </p>

            <p className="mt-3 border-t border-[#ECE7F4] pt-2 text-xs text-[#65577B]">
              For{' '}
              <Link
                to="/gigs/$gigId"
                params={{ gigId: String(rev.gigId) }}
                className="font-semibold text-[#330066] hover:underline"
              >
                {rev.gigTitle}
              </Link>
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function PublicProfilePage() {
  const { currentUser, profileResult } = Route.useLoaderData()
  const { preview } = Route.useSearch()
  const queryClient = useQueryClient()
  const [reportOpen, setReportOpen] = useState(false)

  const [flyerView, setFlyerView] = useState<'grid' | 'list'>('grid')
  const [flyerSort, setFlyerSort] = useState<GigSortOption>('newest')

  const [reviewView, setReviewView] = useState<'cards' | 'list'>('cards')
  const [reviewSort, setReviewSort] = useState<
    'newest' | 'highest' | 'lowest'
  >('newest')
  const [starFilter, setStarFilter] = useState<number | null>(null)
  const [groupByStars, setGroupByStars] = useState(false)

  const gigs =
    profileResult.status === 'ok' ? profileResult.profile.gigs : []
  const reviews =
    profileResult.status === 'ok' ? profileResult.profile.reviews : []

  const sortedGigs = useMemo(() => {
    const copy = [...gigs]
    switch (flyerSort) {
      case 'best_selling':
        return copy.sort(
          (a, b) =>
            b.completedOrderCount - a.completedOrderCount ||
            b.reviewCount - a.reviewCount ||
            b.createdAt.localeCompare(a.createdAt),
        )
      case 'highest_rated':
        return copy.sort(
          (a, b) =>
            b.avgRating - a.avgRating ||
            b.reviewCount - a.reviewCount ||
            b.createdAt.localeCompare(a.createdAt),
        )
      case 'price_asc':
        return copy.sort(
          (a, b) => a.price - b.price || b.createdAt.localeCompare(a.createdAt),
        )
      case 'price_desc':
        return copy.sort(
          (a, b) => b.price - a.price || b.createdAt.localeCompare(a.createdAt),
        )
      default:
        return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    }
  }, [gigs, flyerSort])

  const starCounts = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
    for (const r of reviews) {
      if (r.rating >= 1 && r.rating <= 5) {
        counts[r.rating] = (counts[r.rating] ?? 0) + 1
      }
    }
    return counts
  }, [reviews])

  const filteredReviews = useMemo(() => {
    const base =
      starFilter === null
        ? [...reviews]
        : reviews.filter((r) => r.rating === starFilter)
    if (reviewSort === 'highest') {
      return base.sort(
        (a, b) => b.rating - a.rating || b.createdAt.localeCompare(a.createdAt),
      )
    }
    if (reviewSort === 'lowest') {
      return base.sort(
        (a, b) => a.rating - b.rating || b.createdAt.localeCompare(a.createdAt),
      )
    }
    return base.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [reviews, starFilter, reviewSort])

  const groupedReviews = useMemo(() => {
    const order = reviewSort === 'lowest' ? [1, 2, 3, 4, 5] : [5, 4, 3, 2, 1]
    return order
      .map((star) => ({
        star,
        items: filteredReviews.filter((r) => r.rating === star),
      }))
      .filter((bucket) => bucket.items.length > 0)
  }, [filteredReviews, reviewSort])

  if (profileResult.status === 'not_found') {
    return (
      <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16">
          <Card className="border border-[#DCD3EC] bg-white p-4 ring-0">
            <CardContent className="p-4 text-center">
              <h1 className="font-display text-2xl font-bold text-[#330066]">
                Student profile unavailable
              </h1>
              <p className="mt-2 text-sm text-[#4B3D60]">
                This student account could not be found or is no longer active
                on UiTM STEP.
              </p>
              <div className="mt-6 flex justify-center">
                <Button asChild className="rounded-full px-5 font-bold">
                  <Link
                    to="/marketplace"
                    search={{ search: '', campus: undefined, tag: '', page: 1 }}
                  >
                    <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                    Browse Marketplace
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    )
  }

  const { user, stats } = profileResult.profile
  const isOwnProfile = currentUser?.userId === user.userId
  const canReport = Boolean(
    currentUser && currentUser.role === 'student' && !isOwnProfile,
  )
  const roundedStars = Math.round(stats.overallRating)

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />

      <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-8 sm:px-6 lg:px-10">
        {preview && isOwnProfile && (
          <div className="mb-5 flex flex-col items-start justify-between gap-3 rounded-xl border border-[#330066]/25 bg-[#EDE7F6] px-4 py-3 text-sm sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 font-medium text-[#330066]">
              <Eye aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>
                You are previewing your public profile as other UiTM students
                see it.
              </span>
            </div>
            <Button
              asChild
              size="sm"
              className="rounded-full px-4 text-xs font-bold"
            >
              <Link to="/profile">Exit Preview</Link>
            </Button>
          </div>
        )}

        {/* Architectural Student Header */}
        <section className="rounded-2xl border border-[#4F1A85] bg-[#330066] p-6 text-white shadow-[0_10px_28px_-14px_rgba(51,0,102,0.55)] sm:p-8">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
            <Avatar className="h-24 w-24 shrink-0 border-4 border-[#FFD700] after:border-transparent sm:h-28 sm:w-28">
              {user.profilePicture && (
                <AvatarImage src={user.profilePicture} alt={user.name} />
              )}
              <AvatarFallback className="bg-[#FFD700] font-display text-2xl font-extrabold text-[#330066]">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 flex-1 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
                <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  {user.name}
                </h1>
                {user.isVerified && (
                  <Badge className="rounded-full border-0 bg-[#FFD700] px-3 py-1 text-xs font-bold text-[#330066]">
                    <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                    Verified UiTM Student
                  </Badge>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-white/90 sm:justify-start">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <MapPin
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-[#FFD700]"
                  />
                  <span>{user.campus}</span>
                  <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-xs font-bold text-[#FFE875]">
                    {user.campusCode}
                  </span>
                </span>

                <span className="inline-flex items-center gap-1.5 text-xs text-white/80">
                  <Calendar aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  Joined {formatMonthYear(user.createdAt)}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Main 2-column grid */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Sticky Sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-24 lg:col-span-4">
            <Card className="border border-[#DCD3EC] bg-white ring-0">
              <CardHeader className="border-b border-[#E5DFEF]">
                <CardTitle className="font-display text-lg font-bold text-[#14111D]">
                  About Student
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-xs font-bold text-[#65577B]">Biography</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[#4B3D60]">
                    {user.bio?.trim()
                      ? user.bio
                      : 'This student has not added a bio yet.'}
                  </p>
                </div>
                <Separator className="bg-[#ECE7F4]" />
                <div>
                  <p className="text-xs font-bold text-[#65577B]">Campus</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#1B112B]">
                    {user.campus}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-[#DCD3EC] bg-white ring-0">
              <CardHeader className="border-b border-[#E5DFEF]">
                <CardTitle className="font-display text-lg font-bold text-[#14111D]">
                  Reputation &amp; Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <div className="rounded-xl border border-[#DCD3EC] bg-[#F7F5FB] px-4 py-3 text-center">
                    <span className="block font-mono text-3xl font-extrabold text-[#330066] tabular-nums">
                      {stats.reviewCount > 0
                        ? stats.overallRating.toFixed(1)
                        : '—'}
                    </span>
                    <span className="text-xs font-semibold text-[#65577B]">
                      Out of 5
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((starIndex) => (
                        <Star
                          key={starIndex}
                          aria-hidden="true"
                          className={
                            starIndex <= roundedStars && stats.reviewCount > 0
                              ? 'h-4 w-4 fill-[#D99B00] text-[#D99B00]'
                              : 'h-4 w-4 fill-[#E5DFEF] text-[#E5DFEF]'
                          }
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-xs font-medium text-[#4B3D60]">
                      {stats.reviewCount}{' '}
                      {stats.reviewCount === 1
                        ? 'buyer review'
                        : 'buyer reviews'}
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#ECE7F4] pt-4">
                  <div className="rounded-xl border border-[#ECE7F4] bg-[#FAF9FC] p-3 text-center">
                    <span className="block font-mono text-xl font-bold text-[#14111D] tabular-nums">
                      {stats.activeGigCount}
                    </span>
                    <span className="text-xs font-medium text-[#65577B]">
                      Active Flyers
                    </span>
                  </div>
                  <div className="rounded-xl border border-[#ECE7F4] bg-[#FAF9FC] p-3 text-center">
                    <span className="block font-mono text-xl font-bold text-[#14111D] tabular-nums">
                      {stats.completedSalesCount}
                    </span>
                    <span className="text-xs font-medium text-[#65577B]">
                      Completed Orders
                    </span>
                  </div>
                </div>

                <div className="mt-5 space-y-2.5">
                  {isOwnProfile ? (
                    <Button asChild className="w-full rounded-full font-bold">
                      <Link to="/profile">
                        <Pencil aria-hidden="true" className="h-4 w-4" />
                        Edit My Profile
                      </Link>
                    </Button>
                  ) : (
                    <Button asChild className="w-full rounded-full font-bold">
                      <Link
                        to="/chat"
                        search={{ user: user.userId }}
                      >
                        <MessageSquare aria-hidden="true" className="h-4 w-4" />
                        Message Student
                      </Link>
                    </Button>
                  )}

                  {canReport && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setReportOpen(true)}
                      className="w-full rounded-full text-xs font-semibold text-[#65577B] hover:bg-rose-50 hover:text-[#BE123C]"
                    >
                      <Flag aria-hidden="true" className="h-3.5 w-3.5" />
                      Report this user
                    </Button>
                  )}

                  {!currentUser && (
                    <p className="pt-1 text-center text-xs text-[#65577B]">
                      <Link
                        to="/login"
                        className="font-semibold text-[#330066] hover:underline"
                      >
                        Sign in
                      </Link>{' '}
                      to message or report this user.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </aside>

          {/* Right Main Column: Flyers & Reviews */}
          <section className="lg:col-span-8">
            <Tabs defaultValue="flyers" className="w-full">
              <TabsList className="mb-6 grid h-11 w-full max-w-md grid-cols-2 items-stretch rounded-full border border-[#DCD3EC] bg-white p-1 group-data-horizontal/tabs:h-11">
                <TabsTrigger
                  value="flyers"
                  className="h-full rounded-full border-0 px-4 py-0 text-sm font-bold text-[#4B3D60] data-[state=active]:bg-[#330066] data-[state=active]:text-white data-[state=active]:shadow-none"
                >
                  Active Flyers ({gigs.length})
                </TabsTrigger>
                <TabsTrigger
                  value="reviews"
                  className="h-full rounded-full border-0 px-4 py-0 text-sm font-bold text-[#4B3D60] data-[state=active]:bg-[#330066] data-[state=active]:text-white data-[state=active]:shadow-none"
                >
                  Buyer Reviews ({reviews.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="flyers" className="mt-0">
                {gigs.length === 0 ? (
                  <Card className="border border-[#DCD3EC] bg-white ring-0">
                    <CardContent className="py-12 text-center">
                      <h2 className="font-display text-lg font-bold text-[#14111D]">
                        No active flyers yet
                      </h2>
                      <p className="mt-1 text-sm text-[#4B3D60]">
                        {isOwnProfile
                          ? 'Post a service flyer to start receiving student orders.'
                          : 'This student does not have any active services listed right now.'}
                      </p>
                      {isOwnProfile && (
                        <div className="mt-5">
                          <Button
                            asChild
                            className="rounded-full px-5 font-bold"
                          >
                            <Link to="/gigs/new">Post a Gig</Link>
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <ArrowUpDown
                          aria-hidden="true"
                          className="h-3.5 w-3.5 text-[#65577B]"
                        />
                        <Select
                          value={flyerSort}
                          onValueChange={(val) =>
                            setFlyerSort(val as GigSortOption)
                          }
                        >
                          <SelectTrigger
                            aria-label="Sort active flyers"
                            className="h-9 w-[185px] rounded-full border-[#DCD3EC] bg-white px-3.5 text-xs font-semibold text-[#1B112B]"
                          >
                            <SelectValue placeholder="Sort by" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="newest">Newest</SelectItem>
                            <SelectItem value="best_selling">
                              Best Selling
                            </SelectItem>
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
                        aria-label="Active flyers view mode"
                        className="inline-flex h-9 items-center rounded-full border border-[#DCD3EC] bg-white p-0.5"
                      >
                        <button
                          type="button"
                          onClick={() => setFlyerView('grid')}
                          aria-pressed={flyerView === 'grid'}
                          aria-label="Grid view"
                          className={`inline-flex h-full cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                            flyerView === 'grid'
                              ? 'bg-[#330066] text-white'
                              : 'text-[#4B3D60] hover:text-[#330066]'
                          }`}
                        >
                          <LayoutGrid
                            aria-hidden="true"
                            className="h-3.5 w-3.5"
                          />
                          <span>Grid</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFlyerView('list')}
                          aria-pressed={flyerView === 'list'}
                          aria-label="List view"
                          className={`inline-flex h-full cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                            flyerView === 'list'
                              ? 'bg-[#330066] text-white'
                              : 'text-[#4B3D60] hover:text-[#330066]'
                          }`}
                        >
                          <List aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>List</span>
                        </button>
                      </div>
                    </div>

                    {flyerView === 'grid' ? (
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                        {sortedGigs.map((gig) => (
                          <FlyerCard
                            key={gig.gigId}
                            gig={gig}
                            headingLevel="h2"
                            userCampus={currentUser?.campus ?? null}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {sortedGigs.map((gig) => (
                          <FlyerListRow
                            key={gig.gigId}
                            gig={gig}
                            headingLevel="h2"
                            userCampus={currentUser?.campus ?? null}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="reviews" className="mt-0">
                {reviews.length === 0 ? (
                  <Card className="border border-[#DCD3EC] bg-white ring-0">
                    <CardContent className="py-12 text-center">
                      <h2 className="font-display text-lg font-bold text-[#14111D]">
                        No buyer reviews yet
                      </h2>
                      <p className="mt-1 text-sm text-[#4B3D60]">
                        Reviews appear here once buyers complete orders and
                        leave feedback.
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {/* Star Filter Pills + Controls */}
                    <div className="flex flex-col gap-3">
                      <div
                        role="group"
                        aria-label="Filter reviews by star rating"
                        className="flex flex-wrap items-center gap-1.5"
                      >
                        <button
                          type="button"
                          onClick={() => setStarFilter(null)}
                          aria-pressed={starFilter === null}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                            starFilter === null
                              ? 'border-[#330066] bg-[#330066] text-white'
                              : 'border-[#DCD3EC] bg-white text-[#1B112B] hover:border-[#330066]'
                          }`}
                        >
                          <span>All</span>
                          <span
                            className={`font-mono text-xs tabular-nums ${
                              starFilter === null
                                ? 'text-[#FFD700]'
                                : 'text-[#65577B]'
                            }`}
                          >
                            {reviews.length}
                          </span>
                        </button>

                        {[5, 4, 3, 2, 1].map((star) => {
                          const count = starCounts[star] ?? 0
                          const active = starFilter === star
                          return (
                            <button
                              key={star}
                              type="button"
                              disabled={count === 0 && !active}
                              onClick={() =>
                                setStarFilter(active ? null : star)
                              }
                              aria-pressed={active}
                              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                                active
                                  ? 'cursor-pointer border-[#330066] bg-[#330066] text-white'
                                  : count === 0
                                    ? 'cursor-not-allowed border-[#E5DFEF] bg-[#FAF9FC] text-[#9A8FB0]'
                                    : 'cursor-pointer border-[#DCD3EC] bg-white text-[#1B112B] hover:border-[#330066]'
                              }`}
                            >
                              <span className="font-mono tabular-nums">
                                {star}
                              </span>
                              <Star
                                aria-hidden="true"
                                className={`h-3 w-3 ${
                                  active
                                    ? 'fill-[#FFD700] text-[#FFD700]'
                                    : count === 0
                                      ? 'fill-[#DCD3EC] text-[#DCD3EC]'
                                      : 'fill-[#D99B00] text-[#D99B00]'
                                }`}
                              />
                              <span
                                className={`font-mono text-xs tabular-nums ${
                                  active ? 'text-[#FFD700]' : 'text-[#65577B]'
                                }`}
                              >
                                ({count})
                              </span>
                            </button>
                          )
                        })}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="flex items-center gap-1.5">
                            <ArrowUpDown
                              aria-hidden="true"
                              className="h-3.5 w-3.5 text-[#65577B]"
                            />
                            <Select
                              value={reviewSort}
                              onValueChange={(val) =>
                                setReviewSort(
                                  val as 'newest' | 'highest' | 'lowest',
                                )
                              }
                            >
                              <SelectTrigger
                                aria-label="Sort buyer reviews"
                                className="h-9 w-[165px] rounded-full border-[#DCD3EC] bg-white px-3.5 text-xs font-semibold text-[#1B112B]"
                              >
                                <SelectValue placeholder="Sort reviews" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="newest">Newest</SelectItem>
                                <SelectItem value="highest">
                                  Highest Rated
                                </SelectItem>
                                <SelectItem value="lowest">
                                  Lowest Rated
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <button
                            type="button"
                            onClick={() => setGroupByStars((prev) => !prev)}
                            aria-pressed={groupByStars}
                            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                              groupByStars
                                ? 'border-[#330066] bg-[#330066] text-white'
                                : 'border-[#DCD3EC] bg-white text-[#4B3D60] hover:border-[#330066] hover:text-[#330066]'
                            }`}
                          >
                            <Layers
                              aria-hidden="true"
                              className="h-3.5 w-3.5"
                            />
                            <span>Group by stars</span>
                          </button>
                        </div>

                        <div
                          role="group"
                          aria-label="Reviews view mode"
                          className="inline-flex h-9 items-center rounded-full border border-[#DCD3EC] bg-white p-0.5"
                        >
                          <button
                            type="button"
                            onClick={() => setReviewView('cards')}
                            aria-pressed={reviewView === 'cards'}
                            aria-label="Cards view"
                            className={`inline-flex h-full cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                              reviewView === 'cards'
                                ? 'bg-[#330066] text-white'
                                : 'text-[#4B3D60] hover:text-[#330066]'
                            }`}
                          >
                            <LayoutGrid
                              aria-hidden="true"
                              className="h-3.5 w-3.5"
                            />
                            <span>Cards</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setReviewView('list')}
                            aria-pressed={reviewView === 'list'}
                            aria-label="List view"
                            className={`inline-flex h-full cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                              reviewView === 'list'
                                ? 'bg-[#330066] text-white'
                                : 'text-[#4B3D60] hover:text-[#330066]'
                            }`}
                          >
                            <List aria-hidden="true" className="h-3.5 w-3.5" />
                            <span>List</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {filteredReviews.length === 0 ? (
                      <Card className="border border-[#DCD3EC] bg-white ring-0">
                        <CardContent className="py-10 text-center">
                          <p className="text-sm font-semibold text-[#1B112B]">
                            No {starFilter}-star reviews
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setStarFilter(null)}
                            className="mt-3 rounded-full border-[#330066] text-xs font-bold text-[#330066]"
                          >
                            Show all reviews
                          </Button>
                        </CardContent>
                      </Card>
                    ) : groupByStars ? (
                      <div className="space-y-5">
                        {groupedReviews.map((bucket) => (
                          <div key={bucket.star} className="space-y-2.5">
                            <div className="flex items-center gap-2 border-b border-[#DCD3EC] pb-2">
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((i) => (
                                  <Star
                                    key={i}
                                    aria-hidden="true"
                                    className={
                                      i <= bucket.star
                                        ? 'h-3.5 w-3.5 fill-[#D99B00] text-[#D99B00]'
                                        : 'h-3.5 w-3.5 fill-[#E5DFEF] text-[#E5DFEF]'
                                    }
                                  />
                                ))}
                              </div>
                              <h3 className="font-display text-sm font-bold text-[#14111D]">
                                {bucket.star}{' '}
                                {bucket.star === 1 ? 'Star' : 'Stars'}
                              </h3>
                              <span className="rounded-full bg-[#EDE7F6] px-2 py-0.5 font-mono text-xs font-bold text-[#330066] tabular-nums">
                                {bucket.items.length}
                              </span>
                            </div>
                            <ProfileReviewItems
                              items={bucket.items}
                              view={reviewView}
                            />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <ProfileReviewItems
                        items={filteredReviews}
                        view={reviewView}
                      />
                    )}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </section>
        </div>
      </main>

      {canReport && (
        <ReportUserDialog
          open={reportOpen}
          onOpenChange={setReportOpen}
          reportedUserId={user.userId}
          reportedUserName={user.name}
          onSubmitted={() => {
            void queryClient.invalidateQueries({
              queryKey: ['my-submitted-reports'],
            })
          }}
        />
      )}

      <Footer />
    </div>
  )
}
