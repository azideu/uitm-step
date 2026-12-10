import { useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Search, Star } from 'lucide-react'
import { useState } from 'react'
import { formatRm } from '../lib/uitm'
import {
  getGigById,
  type GigListItem,
  type TagSummary,
} from '../server/marketplace'

interface HeroSectionProps {
  showcaseGigs: GigListItem[]
  tags: TagSummary[]
}

const CARD_SLOTS = [
  {
    posClass: 'top-0 left-0 w-[296px] -rotate-[2deg] z-10',
    avatarBg: 'bg-[#330066]',
  },
  {
    posClass: 'top-[154px] right-0 w-[296px] rotate-[1.5deg] z-20',
    avatarBg: 'bg-[#0B5E48]',
  },
  {
    posClass: 'bottom-0 left-6 w-[296px] -rotate-[1deg] z-30',
    avatarBg: 'bg-[#4F1A85]',
  },
]

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return (parts[0]?.slice(0, 2) || 'US').toUpperCase()
}

function selectShowcaseCards(gigs: GigListItem[]): GigListItem[] {
  if (gigs.length <= 3) return gigs
  // Prefer indices 0, 1, and 3 when 4+ exist so all 3 cards highlight distinct sellers/campuses
  const candidate = [gigs[0], gigs[1], gigs[3]].filter(Boolean)
  const uniqueIds = new Set(candidate.map((g) => g.gigId))
  if (uniqueIds.size === 3) return candidate
  return gigs.slice(0, 3)
}

export function HeroSection({ showcaseGigs, tags }: HeroSectionProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')
  const cards = selectShowcaseCards(showcaseGigs)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    void navigate({
      to: '/marketplace',
      search: {
        search: query.trim(),
        campus: undefined,
        tag: '',
        page: 1,
      },
    })
  }

  return (
    <section
      id="hero-section"
      className="relative overflow-hidden border-b border-[#E5DFEF] bg-[#FAF8FD]"
    >
      {/* Full-bleed campus photography backdrop with directional readability scrim so right frosted cards blur real architecture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <img
          src="/images/hero_bg.jpg"
          alt=""
          className="h-full w-full object-cover opacity-[0.34]"
        />
        <div className="hero-ambient-purple top-[-60px] left-[4%]" />
        <div className="hero-ambient-gold right-[8%] bottom-[-40px]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#FAF8FD]/90 via-[#F5F1FA]/72 to-[#F2EFF7]/42" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-[#F2EFF7]" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1344px] px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left column: direct headline, value prop, frosted search bar, popular skill chips */}
          <div className="lg:col-span-7">
            <h1 className="font-display text-[40px] leading-[1.06] font-bold tracking-[-0.03em] text-[#14111D] sm:text-5xl lg:text-[58px]">
              Student talent,
              <br />
              tailored for{' '}
              <span className="text-[#330066]">you.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#4B3D60] sm:text-lg">
              Discover verified UiTM student talent across 34 campuses for
              assignments, creative projects, or campus needs — priced in RM.
            </p>

            <form
              onSubmit={handleSubmit}
              className="hero-glass-surface mt-7 flex max-w-2xl items-center gap-2 rounded-2xl p-2"
            >
              <label htmlFor="hero-search" className="sr-only">
                What service do you need today?
              </label>
              <div className="flex min-w-0 flex-1 items-center gap-2 pl-2">
                <Search
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-[#65577B] sm:h-5 sm:w-5"
                />
                <input
                  id="hero-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="What service do you need today?"
                  className="h-11 min-w-0 w-full bg-transparent text-[13px] text-[#14111D] placeholder-[#65577B] focus:outline-none sm:text-base"
                />
              </div>
              <button
                type="submit"
                className="h-11 shrink-0 cursor-pointer rounded-full bg-[#330066] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#24004A] sm:px-7"
              >
                Search
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#4B3D60]">
              <span className="mr-1 text-[#14111D]">Popular:</span>
              {tags.map((t) => (
                <Link
                  key={t.tagId}
                  to="/marketplace"
                  search={{
                    search: '',
                    campus: undefined,
                    tag: t.name,
                    page: 1,
                  }}
                  className="hero-glass-chip rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#1B112B]"
                >
                  {t.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Right column: 3 asymmetric clickable frosted showcase cards from real PostgreSQL rows */}
          <div className="relative hidden h-[460px] w-full lg:col-span-5 lg:block">
            {cards.map((gig, idx) => {
              const slot = CARD_SLOTS[idx % CARD_SLOTS.length]
              const primaryTag = gig.tags[0] || gig.category
              return (
                <Link
                  key={gig.gigId}
                  to="/gigs/$gigId"
                  params={{ gigId: String(gig.gigId) }}
                  onMouseEnter={() => {
                    void queryClient.prefetchQuery({
                      queryKey: ['gig', gig.gigId],
                      queryFn: () => getGigById({ data: { gigId: gig.gigId } }),
                    })
                  }}
                  className={`hero-glass-card absolute block rounded-xl p-5 ${slot.posClass}`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-brand text-xs font-bold text-white ${slot.avatarBg}`}
                    >
                      {getInitials(gig.sellerName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-[#14111D]">
                        {gig.sellerName}
                      </div>
                      <div className="truncate text-xs font-medium text-[#4B3D60]">
                        {gig.title} ({gig.sellerCampusShort})
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#E2DAEE]/80 pt-3">
                    <span className="truncate font-mono text-[11px] font-bold uppercase tracking-wider text-[#330066]">
                      {primaryTag}
                    </span>
                    <span className="shrink-0 font-mono text-sm font-bold text-[#14111D] tabular-nums">
                      {formatRm(gig.price)}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 font-mono text-[#14111D] tabular-nums">
                      <Star
                        aria-hidden="true"
                        className="h-3.5 w-3.5 fill-[#D99B00] text-[#D99B00]"
                      />
                      {gig.reviewCount > 0 ? (
                        <>
                          <span className="font-bold">
                            {gig.avgRating.toFixed(1)}
                          </span>
                          <span className="font-sans text-[#4B3D60]">
                            ({gig.reviewCount}{' '}
                            {gig.reviewCount === 1 ? 'review' : 'reviews'})
                          </span>
                        </>
                      ) : (
                        <span className="font-semibold text-[#4B3D60]">New</span>
                      )}
                    </div>
                    <span className="rounded border border-[#0B5E48]/45 bg-[#F1F8F5] px-2 py-0.5 font-mono text-[9.5px] font-bold tracking-[0.05em] text-[#0B5E48]">
                      VERIFIED · {gig.sellerCampusCode}
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
