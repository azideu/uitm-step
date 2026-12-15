import { useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  BookOpen,
  Clapperboard,
  Code2,
  MapPin,
  Palette,
  PenLine,
  Play,
  Star,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { formatRm, getCampusMatchValues } from '../lib/uitm'
import { getGigById, type GigListItem } from '../server/marketplace'

interface FlyerCardProps {
  gig: GigListItem
  headingLevel?: 'h2' | 'h3'
  userCampus?: string | null
  staggerClass?: string
  previewMode?: boolean
}

const AVATAR_TONES = ['bg-[#330066]', 'bg-[#0B5E48]', 'bg-[#4F1A85]'] as const

function getSellerInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return (parts[0]?.slice(0, 2) || 'US').toUpperCase()
}

function getSpecimenTheme(categoryOrTag: string) {
  const key = categoryOrTag.toLowerCase()
  if (key.includes('program') || key.includes('tech')) {
    return {
      surface: 'bg-[#F4F1FA] border-[#DFD6F0]',
      ink: 'text-[#330066]',
      Icon: Code2,
    }
  }
  if (key.includes('design') || key.includes('creative')) {
    return {
      surface: 'bg-[#FAF2F8] border-[#EBD8E7]',
      ink: 'text-[#5B1B54]',
      Icon: Palette,
    }
  }
  if (key.includes('video') || key.includes('sound') || key.includes('audio')) {
    return {
      surface: 'bg-[#F3F2FB] border-[#DDD9F2]',
      ink: 'text-[#3B2478]',
      Icon: Clapperboard,
    }
  }
  if (key.includes('writ') || key.includes('admin') || key.includes('career')) {
    return {
      surface: 'bg-[#FBF8EF] border-[#EAE1C8]',
      ink: 'text-[#634B0B]',
      Icon: PenLine,
    }
  }
  return {
    surface: 'bg-[#F1F8F5] border-[#D2E7DF]',
    ink: 'text-[#0B5E48]',
    Icon: BookOpen,
  }
}

export function FlyerCard({
  gig,
  headingLevel = 'h3',
  userCampus = null,
  staggerClass = '',
  previewMode = false,
}: FlyerCardProps) {
  const queryClient = useQueryClient()
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    setImgFailed(false)
  }, [gig.imageUrl])

  const hasLiveImage = Boolean(gig.imageUrl && !imgFailed)
  const primaryTag = gig.tags[0] || gig.category
  const theme = getSpecimenTheme(primaryTag)
  const DisciplineIcon = theme.Icon
  const HeadingTag = headingLevel

  const isSameCampus = Boolean(
    userCampus &&
      getCampusMatchValues(userCampus).some((val) =>
        getCampusMatchValues(gig.sellerCampus).includes(val),
      ),
  )

  const avatarTone = AVATAR_TONES[Math.abs(gig.sellerId) % AVATAR_TONES.length]
  const ratingAriaLabel =
    gig.reviewCount > 0
      ? `Rated ${gig.avgRating.toFixed(1)} out of 5 from ${gig.reviewCount} ${gig.reviewCount === 1 ? 'review' : 'reviews'}`
      : undefined

  function prefetchGig() {
    if (previewMode) return
    void queryClient.prefetchQuery({
      queryKey: ['gig', gig.gigId],
      queryFn: () => getGigById({ data: { gigId: gig.gigId } }),
    })
  }

  const cardClass = `flyer-paper group flex h-full flex-col p-4 ${staggerClass}`

  const cardInner = (
    <>
      <span aria-hidden="true" className="tape-pin-center" />

      <div
        className={`relative aspect-[262/184] w-full overflow-hidden rounded-lg border ${
          hasLiveImage ? 'border-[#ECE7F4] bg-[#F6F4FA]' : theme.surface
        }`}
      >
        {hasLiveImage ? (
          <img
            src={gig.imageUrl!}
            alt=""
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div className="specimen-plate-grid flex h-full w-full flex-col justify-between p-3.5">
            <div className="flex items-start justify-between gap-2">
              <span
                aria-hidden="true"
                className={`flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2DAEE] bg-white shadow-xs ${theme.ink}`}
              >
                <DisciplineIcon className="h-4 w-4" />
              </span>
              <span className="rounded border border-[#E2DAEE] bg-white/90 px-2 py-0.5 font-mono text-xs font-bold tracking-[0.04em] text-[#330066]">
                {gig.sellerCampusCode}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="h-px w-12 bg-[#D7CDE6]" aria-hidden="true" />
              <div
                className={`truncate font-mono text-xs font-semibold ${theme.ink}`}
              >
                {gig.sellerCampusShort}
              </div>
            </div>
          </div>
        )}

        {gig.youtubeUrl && (
          <span
            aria-hidden="true"
            className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded bg-[#330066]/90 px-2 py-0.5 font-mono text-xs font-semibold text-white"
          >
            <Play className="h-3 w-3 fill-current" />
            Demo
          </span>
        )}
      </div>

      <div className="mt-3.5 font-mono text-xs font-bold uppercase tracking-[0.05em] text-[#330066]">
        {primaryTag}
      </div>

      <HeadingTag className="font-display mt-1.5 line-clamp-2 text-[21px] leading-[1.2] font-bold tracking-[-0.015em] text-[#14111D] transition-colors group-hover:text-[#330066]">
        {gig.title}
      </HeadingTag>

      <p className="mt-1.5 line-clamp-2 text-pretty text-sm leading-snug text-[#4B3D60]">
        {gig.description}
      </p>

      <div className="mt-auto flex items-center gap-2 pt-3.5 text-xs">
        <Avatar size="sm" className="after:border-[#E2DAEE]">
          {gig.sellerProfilePicture && (
            <AvatarImage src={gig.sellerProfilePicture} alt="" />
          )}
          <AvatarFallback
            className={`font-brand text-[10px] font-bold text-white ${avatarTone}`}
          >
            {getSellerInitials(gig.sellerName)}
          </AvatarFallback>
        </Avatar>

        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <span className="truncate font-semibold text-[#1B112B]">
            {gig.sellerName}
          </span>
          <span aria-hidden="true" className="text-[#C7B9DF]">
            ·
          </span>
          <span
            title={isSameCampus ? 'Same campus as you' : undefined}
            className={
              isSameCampus
                ? 'inline-flex min-w-0 items-center gap-1 truncate font-semibold text-[#330066]'
                : 'truncate font-medium text-[#4B3D60]'
            }
          >
            {isSameCampus && (
              <MapPin aria-hidden="true" className="h-3 w-3 shrink-0" />
            )}
            <span className="truncate">{gig.sellerCampusShort}</span>
          </span>
        </div>
      </div>

      <div className="flyer-tearoff mt-3 pt-3">
        <div className="flex items-center justify-between gap-2 tabular-nums">
          <span className="font-mono text-base font-bold text-[#330066]">
            {formatRm(gig.price)}
          </span>
          {gig.reviewCount > 0 ? (
            <span
              className="inline-flex shrink-0 items-center gap-1 font-mono text-xs"
              aria-label={ratingAriaLabel}
            >
              <Star
                aria-hidden="true"
                className="h-3.5 w-3.5 fill-[#D99B00] text-[#D99B00]"
              />
              <span className="font-bold text-[#14111D]">
                {gig.avgRating.toFixed(1)}
              </span>
              <span className="font-sans font-normal text-[#65577B]">
                ({gig.reviewCount})
              </span>
            </span>
          ) : (
            <span className="shrink-0 font-sans text-xs font-medium text-[#65577B]">
              New
            </span>
          )}
        </div>
        {gig.youtubeUrl && <span className="sr-only"> (includes video demo)</span>}
      </div>
    </>
  )

  if (previewMode) {
    return <article className={cardClass}>{cardInner}</article>
  }

  return (
    <Link
      to="/gigs/$gigId"
      params={{ gigId: String(gig.gigId) }}
      onMouseEnter={prefetchGig}
      onFocus={prefetchGig}
      className={cardClass}
    >
      {cardInner}
    </Link>
  )
}

export function FlyerListRow({
  gig,
  headingLevel = 'h3',
  userCampus = null,
}: {
  gig: GigListItem
  headingLevel?: 'h2' | 'h3'
  userCampus?: string | null
}) {
  const queryClient = useQueryClient()
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    setImgFailed(false)
  }, [gig.imageUrl])

  const hasLiveImage = Boolean(gig.imageUrl && !imgFailed)
  const primaryTag = gig.tags[0] || gig.category
  const theme = getSpecimenTheme(primaryTag)
  const DisciplineIcon = theme.Icon
  const HeadingTag = headingLevel

  const isSameCampus = Boolean(
    userCampus &&
      getCampusMatchValues(userCampus).some((val) =>
        getCampusMatchValues(gig.sellerCampus).includes(val),
      ),
  )

  const avatarTone = AVATAR_TONES[Math.abs(gig.sellerId) % AVATAR_TONES.length]

  function prefetchGig() {
    void queryClient.prefetchQuery({
      queryKey: ['gig', gig.gigId],
      queryFn: () => getGigById({ data: { gigId: gig.gigId } }),
    })
  }

  return (
    <Link
      to="/gigs/$gigId"
      params={{ gigId: String(gig.gigId) }}
      onMouseEnter={prefetchGig}
      onFocus={prefetchGig}
      className="group flex flex-col gap-3 rounded-xl border border-[#DCD3EC] bg-white p-3.5 transition-colors hover:border-[#330066]/45 hover:bg-[#FCFBFD] sm:flex-row sm:items-center sm:gap-4"
    >
      {/* Thumbnail / Specimen Plate */}
      <div
        className={`relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-lg border sm:h-24 sm:w-32 ${
          hasLiveImage ? 'border-[#ECE7F4] bg-[#F6F4FA]' : theme.surface
        }`}
      >
        {hasLiveImage ? (
          <img
            src={gig.imageUrl!}
            alt=""
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        ) : (
          <div className="specimen-plate-grid flex h-full w-full flex-col justify-between p-2.5">
            <span
              aria-hidden="true"
              className={`flex h-7 w-7 items-center justify-center rounded-md border border-[#E2DAEE] bg-white ${theme.ink}`}
            >
              <DisciplineIcon className="h-3.5 w-3.5" />
            </span>
            <span className="font-mono text-xs font-bold text-[#330066]">
              {gig.sellerCampusCode}
            </span>
          </div>
        )}
        {gig.youtubeUrl && (
          <span
            aria-hidden="true"
            className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-0.5 rounded bg-[#330066]/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white"
          >
            <Play className="h-2.5 w-2.5 fill-current" />
            Demo
          </span>
        )}
      </div>

      {/* Main Details */}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-bold uppercase tracking-[0.04em] text-[#330066]">
            {primaryTag}
          </span>
          {gig.completedOrderCount > 0 && (
            <span className="rounded-full bg-[#F2EFF7] px-2 py-0.5 font-mono text-xs font-semibold text-[#4B3D60] tabular-nums">
              {gig.completedOrderCount}{' '}
              {gig.completedOrderCount === 1 ? 'order' : 'orders'}
            </span>
          )}
        </div>

        <HeadingTag className="font-display mt-1 truncate text-lg font-bold tracking-[-0.01em] text-[#14111D] transition-colors group-hover:text-[#330066]">
          {gig.title}
        </HeadingTag>

        <p className="mt-0.5 line-clamp-1 text-sm text-[#4B3D60]">
          {gig.description}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <Avatar size="sm" className="h-5 w-5 after:border-[#E2DAEE]">
            {gig.sellerProfilePicture && (
              <AvatarImage src={gig.sellerProfilePicture} alt="" />
            )}
            <AvatarFallback
              className={`font-brand text-[10px] font-bold text-white ${avatarTone}`}
            >
              {getSellerInitials(gig.sellerName)}
            </AvatarFallback>
          </Avatar>
          <span className="font-semibold text-[#1B112B]">{gig.sellerName}</span>
          <span aria-hidden="true" className="text-[#C7B9DF]">
            ·
          </span>
          <span
            className={
              isSameCampus
                ? 'inline-flex items-center gap-1 font-semibold text-[#330066]'
                : 'font-medium text-[#4B3D60]'
            }
          >
            {isSameCampus && (
              <MapPin aria-hidden="true" className="h-3 w-3 shrink-0" />
            )}
            {gig.sellerCampusShort}
          </span>
        </div>
      </div>

      {/* Price & Rating */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-dashed border-[#E2DAEE] pt-2.5 sm:flex-col sm:items-end sm:justify-center sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
        <span className="font-mono text-lg font-extrabold text-[#330066] tabular-nums">
          {formatRm(gig.price)}
        </span>
        {gig.reviewCount > 0 ? (
          <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums">
            <Star
              aria-hidden="true"
              className="h-3.5 w-3.5 fill-[#D99B00] text-[#D99B00]"
            />
            <span className="font-bold text-[#14111D]">
              {gig.avgRating.toFixed(1)}
            </span>
            <span className="font-sans font-normal text-[#65577B]">
              ({gig.reviewCount})
            </span>
          </span>
        ) : (
          <span className="text-xs font-medium text-[#65577B]">New</span>
        )}
      </div>
    </Link>
  )
}
