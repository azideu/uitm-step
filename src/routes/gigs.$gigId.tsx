import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Loader2, MapPin, MessageSquare, Pencil, Star } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import { extractYouTubeVideoId, formatRm, getTagFallbackImage } from '../lib/uitm'
import { createOrderForGig, getGigById } from '../server/marketplace'

export const Route = createFileRoute('/gigs/$gigId')({
  loader: async ({ context, params }) => {
    const gigId = Number(params.gigId)
    if (!Number.isInteger(gigId) || gigId <= 0) return
    await context.queryClient.ensureQueryData({
      queryKey: ['gig', gigId],
      queryFn: () => getGigById({ data: { gigId } }),
    })
  },
  component: GigDetailsPage,
})

function GigDetailsPage() {
  const { gigId } = Route.useParams()
  const numericId = Number(gigId)
  const { currentUser } = Route.useRouteContext()
  const navigate = useNavigate()

  const { data: gig } = useSuspenseQuery({
    queryKey: ['gig', numericId],
    queryFn: () => getGigById({ data: { gigId: numericId } }),
  })

  const orderMutation = useMutation({
    mutationFn: () => createOrderForGig({ data: { gigId: numericId } }),
    onSuccess: (res) => {
      if (res.ok) {
        void navigate({
          to: '/checkout/$orderId',
          params: { orderId: String(res.orderId) },
        })
      }
    },
  })

  if (!gig) {
    return (
      <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-16">
          <Card className="border border-[#DCD3EC] p-4 ring-0">
            <CardContent className="p-4">
              <h1 className="font-display text-2xl font-bold text-[#330066]">
                Listing unavailable
              </h1>
              <p className="mt-2 text-sm text-[#4B3D60]">
                This student flyer could not be found.
              </p>
              <div className="mt-5">
                <Button asChild className="rounded-full px-5 font-bold">
                  <Link
                    to="/marketplace"
                    search={{ search: '', campus: undefined, tag: '', page: 1 }}
                  >
                    Return to Marketplace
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

  const coverSrc =
    gig.imageUrl || getTagFallbackImage(gig.tags[0] || gig.category, gig.gigId)
  const youtubeVideoId = extractYouTubeVideoId(gig.youtubeUrl)
  const isOwner = Boolean(currentUser && currentUser.userId === gig.sellerId)
  const isInactive = gig.status !== 'active'

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <Breadcrumb className="mb-6">
          <BreadcrumbList className="text-xs font-semibold text-[#4B3D60]">
            <BreadcrumbItem>
              <BreadcrumbLink asChild className="hover:text-[#330066]">
                <Link to="/">Pinboard</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild className="hover:text-[#330066]">
                <Link
                  to="/marketplace"
                  search={{ search: '', campus: undefined, tag: '', page: 1 }}
                >
                  Marketplace
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-semibold text-[#330066]">
                {gig.title}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="grid gap-8 lg:grid-cols-12">
          <section className="flyer-paper p-6 lg:col-span-8">
            <span aria-hidden="true" className="tape-pin-left" />
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#4B3D60]">
                <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-[#330066]" />
                {gig.sellerCampusShort}
              </span>
              <div className="flex flex-wrap gap-2">
                {gig.tags.map((t) => (
                  <Badge
                    key={t}
                    asChild
                    variant="outline"
                    className="border-[#E2DAEE] bg-[#F2EFF7] px-3 py-1 text-xs font-semibold text-[#330066] hover:border-[#330066]"
                  >
                    <Link
                      to="/marketplace"
                      search={{ search: '', campus: undefined, tag: t, page: 1 }}
                    >
                      {t}
                    </Link>
                  </Badge>
                ))}
              </div>
            </div>

            <Separator className="bg-[#E5DFEF]" />

            <h1 className="font-display mt-5 text-3xl font-bold tracking-tight text-[#330066]">
              {gig.title}
            </h1>

            <img
              src={coverSrc}
              alt={gig.title}
              className="mt-5 aspect-[16/9] w-full rounded-lg border border-[#E5DFEF] object-cover"
            />

            <div className="mt-6">
              <h2 className="text-base font-bold text-[#330066]">
                Service Brief
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#1B112B]">
                {gig.description}
              </p>
            </div>

            {youtubeVideoId && (
              <div className="mt-8 border-t border-[#DCD3EC] pt-6">
                <h2 className="text-base font-bold text-[#330066]">
                  Service Demo Video
                </h2>
                <div className="mt-3 overflow-hidden rounded-lg border border-[#DCD3EC] bg-[#14111D]">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${youtubeVideoId}`}
                    title={`${gig.title} demo video`}
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="aspect-video w-full border-0"
                  />
                </div>
              </div>
            )}

            <div className="mt-8 border-t border-[#DCD3EC] pt-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#330066]">
                  Student Reviews ({gig.reviewCount})
                </h2>
                {gig.reviewCount > 0 && (
                  <div className="flex items-center gap-1.5">
                    <Star
                      aria-hidden="true"
                      className="h-4 w-4 fill-[#D99B00] text-[#D99B00]"
                    />
                    <span className="font-mono text-sm font-bold text-[#330066] tabular-nums">
                      {gig.avgRating.toFixed(1)} / 5.0
                    </span>
                  </div>
                )}
              </div>

              {gig.reviews.length === 0 ? (
                <p className="mt-3 text-sm text-[#4B3D60]">
                  No completed order reviews yet.
                </p>
              ) : (
                <Card className="mt-4 border border-[#DCD3EC] py-0 ring-0">
                  <ul className="divide-y divide-[#E5DFEF]">
                    {gig.reviews.map((rev) => (
                      <li key={rev.reviewId} className="p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-[#1B112B]">
                            {rev.buyerName} · {rev.buyerCampusShort}
                          </span>
                          <div className="flex items-center gap-1">
                            <Star
                              aria-hidden="true"
                              className="h-3.5 w-3.5 fill-[#D99B00] text-[#D99B00]"
                            />
                            <span className="font-mono font-bold text-[#330066] tabular-nums">
                              {rev.rating}.0
                            </span>
                          </div>
                        </div>
                        <p className="mt-2 text-sm text-[#4B3D60]">
                          {rev.reviewText}
                        </p>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </div>
          </section>

          <aside className="space-y-5 lg:col-span-4">
            <div className="flyer-paper p-6">
              <span aria-hidden="true" className="tape-pin-right" />
              <div className="flex items-baseline justify-between border-b border-dashed border-[#D7CDE6] pb-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#4B3D60]">
                  Service Rate
                </span>
                <span className="font-mono text-3xl font-extrabold text-[#330066] tabular-nums">
                  {formatRm(gig.price)}
                </span>
              </div>

              <dl className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[#4B3D60]">Student Seller</dt>
                  <dd className="font-bold text-[#1B112B]">
                    <Link
                      to="/profile/$userId"
                      params={{ userId: String(gig.sellerId) }}
                      search={{ preview: undefined }}
                      className="text-[#330066] hover:underline"
                    >
                      {gig.sellerName}
                    </Link>
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#4B3D60]">Campus Branch</dt>
                  <dd className="font-mono font-semibold text-[#330066]">
                    {gig.sellerCampusShort} ({gig.sellerCampusCode})
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#4B3D60]">Order Lifecycle</dt>
                  <dd className="font-mono text-[#1B112B]">
                    Pending → Paid → Delivered → Complete
                  </dd>
                </div>
              </dl>

              {orderMutation.data && !orderMutation.data.ok && (
                <Alert
                  variant="destructive"
                  className="mt-4 rounded-xl border-rose-300 bg-rose-50"
                >
                  <AlertDescription className="text-xs font-semibold text-rose-800">
                    {orderMutation.data.error}
                  </AlertDescription>
                </Alert>
              )}

              <div className="mt-6 space-y-2.5">
                {isOwner ? (
                  <>
                    <Alert
                      className={`rounded-xl ${
                        isInactive
                          ? 'border-[#B89200]/40 bg-[#FFFBE8]'
                          : 'border-[#0F7B5F]/35 bg-[#F1F8F5]'
                      }`}
                    >
                      <AlertDescription
                        className={`text-xs font-semibold ${
                          isInactive ? 'text-[#330066]' : 'text-[#0B5E48]'
                        }`}
                      >
                        Your listing status:{' '}
                        <strong className="font-mono uppercase">
                          {isInactive ? 'Paused' : 'Active'}
                        </strong>
                      </AlertDescription>
                    </Alert>
                    <Button
                      asChild
                      size="lg"
                      className="h-11 w-full rounded-full font-bold"
                    >
                      <Link
                        to="/gigs/$gigId/edit"
                        params={{ gigId: String(gig.gigId) }}
                      >
                        <Pencil className="h-4 w-4" />
                        Edit Listing
                      </Link>
                    </Button>
                  </>
                ) : isInactive ? (
                  <Alert className="rounded-xl border-[#DCD3EC] bg-[#F2EFF7]">
                    <AlertDescription className="text-xs font-semibold text-[#330066]">
                      This listing is currently paused by the student seller.
                    </AlertDescription>
                  </Alert>
                ) : currentUser ? (
                  <>
                    <Button
                      type="button"
                      size="lg"
                      disabled={orderMutation.isPending}
                      onClick={() => orderMutation.mutate()}
                      className="h-11 w-full rounded-full font-bold"
                    >
                      {orderMutation.isPending && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                      {orderMutation.isPending
                        ? 'Creating Order...'
                        : `Hire Student · ${formatRm(gig.price)}`}
                    </Button>
                    {currentUser.role === 'student' && (
                      <Button
                        asChild
                        variant="outline"
                        size="lg"
                        className="h-10 w-full rounded-full border-[#330066] bg-white font-bold text-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
                      >
                        <Link to="/chat" search={{ user: gig.sellerId }}>
                          <MessageSquare className="h-4 w-4" />
                          Message Seller
                        </Link>
                      </Button>
                    )}
                  </>
                ) : (
                  <Button
                    asChild
                    size="lg"
                    className="h-11 w-full rounded-full font-bold"
                  >
                    <Link to="/login">
                      Sign in with @student.uitm.edu.my to Hire
                    </Link>
                  </Button>
                )}
              </div>
            </div>

            {gig.sellerBio && (
              <Card className="border border-[#DCD3EC] p-5 ring-0">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#330066]">
                    About {gig.sellerName}
                  </h2>
                  <Link
                    to="/profile/$userId"
                    params={{ userId: String(gig.sellerId) }}
                    search={{ preview: undefined }}
                    className="text-xs font-semibold text-[#330066] hover:underline"
                  >
                    View Profile
                  </Link>
                </div>
                <p className="text-xs leading-relaxed text-[#4B3D60]">
                  {gig.sellerBio}
                </p>
              </Card>
            )}
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  )
}
