import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowRight, BookOpen, Clock } from 'lucide-react'
import { z } from 'zod'
import { Badge } from '@/components/ui/badge'
import { Footer } from '../components/Footer'
import { GuideCover } from '../components/GuideCover'
import { Navbar } from '../components/Navbar'
import {
  filterGuidesByTopic,
  GUIDE_TOPICS,
  MARKETPLACE_DISCIPLINE_LINKS,
} from '../lib/guides'

const guidesSearchSchema = z.object({
  topic: z
    .enum(['career', 'finance', 'student-life'])
    .optional()
    .catch(undefined),
})

export const Route = createFileRoute('/guides/')({
  validateSearch: (search) => guidesSearchSchema.parse(search),
  component: GuidesIndexPage,
})

function GuidesIndexPage() {
  const { currentUser } = Route.useRouteContext()
  const { topic } = Route.useSearch()
  const guides = filterGuidesByTopic(topic)
  const activeTopicInfo = GUIDE_TOPICS.find((t) => t.id === topic)

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-10 sm:px-6 sm:py-12">
        <header className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#330066] sm:text-4xl">
            Student Seller &amp; Buyer Guides
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#4B3D60] sm:text-base">
            {activeTopicInfo
              ? activeTopicInfo.description
              : 'Practical playbooks for building a student portfolio, pricing your first gig, and delivering safely across UiTM campuses.'}
          </p>
        </header>

        <nav
          aria-label="Filter guides by topic"
          className="mt-6 flex flex-wrap items-center gap-2"
        >
          <Link
            to="/guides"
            search={{ topic: undefined }}
            className={`rounded-full border px-4 py-1.5 text-xs font-bold transition-colors duration-150 ${
              !topic
                ? 'border-[#330066] bg-[#330066] text-white'
                : 'border-[#DCD3EC] bg-white text-[#1B112B] hover:border-[#330066] hover:text-[#330066]'
            }`}
          >
            All Guides
          </Link>
          {GUIDE_TOPICS.map((item) => {
            const isActive = topic === item.id
            return (
              <Link
                key={item.id}
                to="/guides"
                search={{ topic: item.id }}
                className={`rounded-full border px-4 py-1.5 text-xs font-bold transition-colors duration-150 ${
                  isActive
                    ? 'border-[#330066] bg-[#330066] text-white'
                    : 'border-[#DCD3EC] bg-white text-[#1B112B] hover:border-[#330066] hover:text-[#330066]'
                }`}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        <section
          aria-label="Student guides"
          className={`mt-8 grid grid-cols-1 gap-6 ${
            guides.length === 1 ? 'md:grid-cols-2' : 'md:grid-cols-3'
          }`}
        >
          {guides.map((guide) => (
            <Link
              key={guide.slug}
              to="/guides/$slug"
              params={{ slug: guide.slug }}
              className="flyer-paper group flex flex-col p-5"
            >
              <span aria-hidden="true" className="tape-pin-left" />
              <span aria-hidden="true" className="tape-pin-right" />

              <GuideCover cover={guide.cover} variant="card" />

              <div className="mt-4 flex items-center justify-between gap-2">
                <Badge
                  variant="secondary"
                  className="border border-[#DCD3EC] bg-[#F2EFF7] text-xs font-semibold text-[#330066]"
                >
                  {guide.topicLabel}
                </Badge>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-[#4B3D60]">
                  <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                  {guide.readTime}
                </span>
              </div>

              <h2 className="font-display mt-3 text-lg leading-snug font-bold text-[#14111D] transition-colors duration-150 group-hover:text-[#330066]">
                {guide.cardTitle}
              </h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4B3D60]">
                {guide.summary}
              </p>

              <div className="mt-4 flex items-center gap-1.5 border-t border-dashed border-[#D7CDE6] pt-3 text-xs font-bold text-[#330066]">
                <BookOpen aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Read full guide</span>
                <ArrowRight
                  aria-hidden="true"
                  className="ml-auto h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                />
              </div>
            </Link>
          ))}
        </section>

        <section
          aria-labelledby="disciplines-heading"
          className="flyer-paper mt-12 p-6 sm:p-8"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="disciplines-heading"
                className="font-display text-xl font-bold text-[#330066]"
              >
                Explore Live Marketplace Disciplines
              </h2>
              <p className="mt-1 text-sm text-[#4B3D60]">
                Compare active student flyers and deliverables across UiTM
                campuses.
              </p>
            </div>
            <Link
              to="/marketplace"
              search={{ search: '', campus: undefined, tag: '', page: 1 }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#330066] underline decoration-[#B89200] decoration-2 underline-offset-4"
            >
              Browse all listings
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {MARKETPLACE_DISCIPLINE_LINKS.map((item) => (
              <Link
                key={item.tag}
                to="/marketplace"
                search={{
                  search: '',
                  campus: undefined,
                  tag: item.tag,
                  page: 1,
                }}
                className="group rounded-lg border border-[#E2DAEE] bg-[#FAF9FC] p-4 transition-colors duration-150 hover:border-[#330066] hover:bg-white"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#14111D] group-hover:text-[#330066]">
                    {item.label}
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    className="h-3.5 w-3.5 shrink-0 text-[#65577B] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#330066]"
                  />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#4B3D60]">
                  {item.description}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
