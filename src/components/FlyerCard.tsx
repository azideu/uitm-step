import { useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Play } from 'lucide-react'
import { formatRm, getTagFallbackImage } from '../lib/uitm'
import { getGigById, type GigListItem } from '../server/marketplace'

interface FlyerCardProps {
  gig: GigListItem
  staggerClass?: string
}

export function FlyerCard({ gig, staggerClass = '' }: FlyerCardProps) {
  const queryClient = useQueryClient()
  const previewSrc =
    gig.imageUrl || getTagFallbackImage(gig.tags[0] || gig.category, gig.gigId)
  const campusUpper = gig.sellerCampusShort.toUpperCase()
  const ratingLabel =
    gig.reviewCount > 0
      ? `${gig.avgRating.toFixed(1)} (${gig.reviewCount})`
      : 'New'

  return (
    <Link
      to="/gigs/$gigId"
      params={{ gigId: String(gig.gigId) }}
      onMouseEnter={() => {
        void queryClient.prefetchQuery({
          queryKey: ['gig', gig.gigId],
          queryFn: () => getGigById({ data: { gigId: gig.gigId } }),
        })
      }}
      className={`flyer-paper group flex h-full flex-col p-2.5 sm:p-4 ${staggerClass}`}
    >
      <span aria-hidden="true" className="tape-pin-left" />
      <span aria-hidden="true" className="tape-pin-right" />

      <div className="relative aspect-[262/184] w-full overflow-hidden rounded-lg border border-[#ECE7F4] bg-[#F6F4FA]">
        <img
          src={previewSrc}
          alt={gig.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
        {gig.youtubeUrl && (
          <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded bg-[#330066]/90 px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
            <Play className="h-3 w-3 fill-current" />
            Demo
          </span>
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 sm:mt-4 sm:gap-2">
        <span className="inline-flex max-w-full items-center truncate rounded border border-[#0B5E48]/45 bg-[#F1F8F5] px-2 py-0.5 font-mono text-[9px] font-bold tracking-[0.05em] text-[#0B5E48] sm:px-2.5 sm:text-[10px]">
          VERIFIED · {campusUpper}
        </span>
      </div>

      <h3 className="font-display mt-2 text-[15px] leading-[1.2] font-bold tracking-[-0.015em] text-[#14111D] transition-colors group-hover:text-[#330066] sm:mt-3 sm:text-[21px]">
        {gig.title}
      </h3>

      <p className="mt-1 line-clamp-2 text-[11.5px] leading-[1.4] text-[#4B3D60] sm:mt-1.5 sm:text-[13px] sm:leading-[1.45]">
        {gig.description}
      </p>

      <div className="flyer-tearoff mt-auto pt-2.5 sm:pt-3.5">
        <div className="mt-1.5 flex items-baseline justify-between gap-2 font-mono text-[11px] font-bold text-[#330066] tabular-nums sm:mt-2.5 sm:text-[12.5px]">
          <div className="flex min-w-0 items-baseline gap-1.5">
            <span className="shrink-0">{formatRm(gig.price)}</span>
            <span className="hidden truncate font-medium text-[#4B3D60] sm:inline">
              · {gig.sellerCampusShort}
            </span>
          </div>
          <span className="shrink-0">{ratingLabel}</span>
        </div>
      </div>
    </Link>
  )
}
