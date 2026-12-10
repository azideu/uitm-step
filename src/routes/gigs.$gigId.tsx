import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { MapPin } from 'lucide-react'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import { formatRm, getTagFallbackImage } from '../lib/uitm'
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
        void navigate({ to: '/dashboard' })
      }
    },
  })

  if (!gig) {
    return (
      <div className="min-h-screen bg-[#F2EFF7] text-[#1B112B]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto max-w-4xl px-4 py-16">
          <div className="border border-[#DCD3EC] bg-white p-8">
            <h1 className="text-2xl font-bold text-[#330066]">
              Listing unavailable
            </h1>
            <p className="mt-2 text-sm text-[#4B3D60]">
              This student flyer could not be found.
            </p>
            <Link
              to="/marketplace"
              search={{ search: '', campus: undefined, tag: '', page: 1 }}
              className="mt-5 inline-block bg-[#330066] px-4 py-2 text-sm font-semibold text-white"
            >
              Return to Marketplace
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  const coverSrc =
    gig.imageUrl || getTagFallbackImage(gig.tags[0] || gig.category, gig.gigId)

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <div className="mb-6 flex items-center gap-2 text-xs font-semibold text-[#4B3D60]">
          <Link to="/" className="hover:text-[#330066]">
            Pinboard
          </Link>
          <span>/</span>
          <Link
            to="/marketplace"
            search={{ search: '', campus: undefined, tag: '', page: 1 }}
            className="hover:text-[#330066]"
          >
            Marketplace
          </Link>
          <span>/</span>
          <span className="text-[#330066]">{gig.title}</span>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <section className="flyer-paper p-6 lg:col-span-8">
            <span aria-hidden="true" className="tape-pin-left" />
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DFEF] pb-4">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#4B3D60]">
                <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-[#330066]" />
                {gig.sellerCampusShort}
              </span>
              <div className="flex flex-wrap gap-2">
                {gig.tags.map((t) => (
                  <Link
                    key={t}
                    to="/marketplace"
                    search={{ search: '', campus: undefined, tag: t, page: 1 }}
                    className="rounded-full border border-[#E2DAEE] bg-[#F2EFF7] px-3 py-1 text-xs font-semibold text-[#330066]"
                  >
                    {t}
                  </Link>
                ))}
              </div>
            </div>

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

            <div className="mt-8 border-t border-[#DCD3EC] pt-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#330066]">
                  Student Reviews ({gig.reviewCount})
                </h2>
                {gig.reviewCount > 0 && (
                  <span className="font-mono text-sm font-bold text-[#330066] tabular-nums">
                    {gig.avgRating.toFixed(1)} / 5.0
                  </span>
                )}
              </div>

              {gig.reviews.length === 0 ? (
                <p className="mt-3 text-sm text-[#4B3D60]">
                  No completed order reviews yet.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#DCD3EC] border border-[#DCD3EC]">
                  {gig.reviews.map((rev) => (
                    <li key={rev.reviewId} className="p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#1B112B]">
                          {rev.buyerName} · {rev.buyerCampusShort}
                        </span>
                        <span className="font-mono font-bold text-[#330066] tabular-nums">
                          {rev.rating}.0 / 5
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-[#4B3D60]">
                        {rev.reviewText}
                      </p>
                    </li>
                  ))}
                </ul>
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
                  <dd className="font-bold text-[#1B112B]">{gig.sellerName}</dd>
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
                <p className="mt-4 border border-rose-300 bg-rose-50 p-3 text-xs font-medium text-rose-800">
                  {orderMutation.data.error}
                </p>
              )}

              <div className="mt-6 space-y-2.5">
                {currentUser ? (
                  <button
                    type="button"
                    disabled={orderMutation.isPending}
                    onClick={() => orderMutation.mutate()}
                    className="w-full cursor-pointer bg-[#330066] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#25004D] disabled:opacity-60"
                  >
                    {orderMutation.isPending
                      ? 'Creating Order...'
                      : `Hire Student · ${formatRm(gig.price)}`}
                  </button>
                ) : (
                  <Link
                    to="/login"
                    className="block w-full bg-[#330066] px-4 py-3 text-center text-sm font-bold text-white transition-colors hover:bg-[#25004D]"
                  >
                    Sign in with @student.uitm.edu.my to Hire
                  </Link>
                )}
              </div>
            </div>

            {gig.sellerBio && (
              <div className="border border-[#DCD3EC] bg-white p-5">
                <h2 className="text-sm font-bold text-[#330066]">
                  About {gig.sellerName}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#4B3D60]">
                  {gig.sellerBio}
                </p>
              </div>
            )}
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  )
}
