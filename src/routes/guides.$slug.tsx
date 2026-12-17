import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, Clock, Lightbulb } from 'lucide-react'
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
import { Footer } from '../components/Footer'
import { GuideCover } from '../components/GuideCover'
import { Navbar } from '../components/Navbar'
import { getGuideBySlug, STUDENT_GUIDES } from '../lib/guides'

export const Route = createFileRoute('/guides/$slug')({
  component: GuideReaderPage,
})

function GuideReaderPage() {
  const { currentUser } = Route.useRouteContext()
  const { slug } = Route.useParams()
  const guide = getGuideBySlug(slug)

  if (!guide) {
    return (
      <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16 sm:px-6">
          <div className="flyer-paper p-8">
            <span aria-hidden="true" className="tape-pin-left" />
            <span aria-hidden="true" className="tape-pin-right" />
            <h1 className="font-display text-2xl font-bold text-[#330066]">
              Guide not found
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#4B3D60]">
              The student playbook you opened does not exist. Choose one of the
              available UiTM STEP guides below.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Button asChild className="rounded-full px-5 font-bold">
                <Link to="/guides" search={{ topic: undefined }}>
                  <ArrowLeft className="h-4 w-4" />
                  All Student Guides
                </Link>
              </Button>
              {STUDENT_GUIDES.map((item) => (
                <Button
                  key={item.slug}
                  asChild
                  variant="outline"
                  className="rounded-full border-[#DCD3EC] text-[#330066] hover:bg-[#F2EFF7]"
                >
                  <Link to="/guides/$slug" params={{ slug: item.slug }}>
                    {item.cardTitle}
                  </Link>
                </Button>
              ))}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  const isStudent = currentUser?.role === 'student'
  const primaryHref = isStudent
    ? guide.cta.primaryMemberTo
    : guide.cta.primaryGuestTo
  const primaryLabel = isStudent
    ? guide.cta.primaryMemberLabel
    : guide.cta.primaryGuestLabel

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <article className="flyer-paper p-6 sm:p-10">
            <span aria-hidden="true" className="tape-pin-left" />
            <span aria-hidden="true" className="tape-pin-right" />

            <Breadcrumb className="mb-5">
              <BreadcrumbList className="text-xs font-semibold text-[#4B3D60]">
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link
                      to="/guides"
                      search={{ topic: undefined }}
                      className="text-[#330066] hover:underline"
                    >
                      Guides
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link
                      to="/guides"
                      search={{ topic: guide.topic }}
                      className="hover:text-[#330066] hover:underline"
                    >
                      {guide.topicLabel}
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage className="font-semibold text-[#1B112B]">
                    {guide.title}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>

            <h1 className="font-display text-2xl leading-tight font-bold tracking-tight text-[#330066] sm:text-4xl">
              {guide.title}
            </h1>

            <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-[#4B3D60] sm:text-lg">
              {guide.subtitle}
            </p>

            <div className="mt-5 mb-7 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-[#E2DAEE] pb-5 text-xs text-[#4B3D60]">
              <Badge
                variant="secondary"
                className="border border-[#DCD3EC] bg-[#F2EFF7] text-xs font-semibold text-[#330066]"
              >
                {guide.topicLabel}
              </Badge>
              <span className="inline-flex items-center gap-2">
                <span className="font-semibold text-[#1B112B]">
                  {guide.updatedLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-[#4B3D60]">
                  <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                  {guide.readTime}
                </span>
              </span>
            </div>

            <GuideCover cover={guide.cover} variant="hero" />

            <div className="mt-8 max-w-[68ch]">
              {guide.intro && (
                <p className="text-base leading-7 text-[#1B112B]">
                  {guide.intro}
                </p>
              )}

              {guide.sections.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  className="mt-9 scroll-mt-24"
                >
                  <h2 className="font-display mb-3 text-xl font-bold text-[#14111D]">
                    {section.heading}
                  </h2>

                  <div className="space-y-4">
                    {section.paragraphs.map((paragraph, idx) => (
                      <p
                        key={idx}
                        className="text-base leading-7 text-[#1B112B]"
                      >
                        {paragraph}
                      </p>
                    ))}
                  </div>

                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="mt-4 list-disc space-y-2.5 pl-5 text-base leading-7 text-[#1B112B]">
                      {section.bullets.map((bullet, idx) => (
                        <li key={idx}>{bullet}</li>
                      ))}
                    </ul>
                  )}

                  {section.tiers && section.tiers.length > 0 && (
                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {section.tiers.map((tier) => (
                        <div
                          key={tier.name}
                          className="rounded-xl border border-[#E2DAEE] bg-[#FAF9FC] p-4"
                        >
                          <p className="text-xs font-bold text-[#4B3D60]">
                            {tier.name}
                          </p>
                          <p className="mt-1 font-mono text-lg font-bold text-[#330066]">
                            {tier.price}
                          </p>
                          <p className="mt-2 text-xs leading-relaxed text-[#4B3D60]">
                            {tier.summary}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {section.tip && (
                    <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#DCD3EC] bg-[#F8F6FC] p-4 sm:p-5">
                      <Lightbulb
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#330066]"
                      />
                      <div>
                        <p className="text-xs font-bold text-[#330066]">
                          {section.tip.title}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-[#1B112B]">
                          {section.tip.body}
                        </p>
                      </div>
                    </div>
                  )}
                </section>
              ))}
            </div>

            <div className="mt-10 rounded-xl border border-[#DCD3EC] bg-[#F2EFF7] p-6">
              <h2 className="font-display text-xl font-bold text-[#330066]">
                {guide.cta.heading}
              </h2>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[#4B3D60]">
                {isStudent
                  ? guide.cta.memberDescription
                  : guide.cta.guestDescription}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" className="rounded-full px-6 font-bold">
                  {primaryHref === '/gigs/new' ? (
                    <Link to="/gigs/new">
                      {primaryLabel}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : primaryHref === '/register' ? (
                    <Link to="/register">
                      {primaryLabel}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <Link
                      to="/marketplace"
                      search={{
                        search: '',
                        campus: undefined,
                        tag: '',
                        page: 1,
                      }}
                    >
                      {primaryLabel}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                </Button>
                {primaryHref !== '/marketplace' && (
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="rounded-full border-[#330066] bg-white px-5 font-bold text-[#330066] hover:bg-[#FAF9FC]"
                  >
                    <Link
                      to="/marketplace"
                      search={{
                        search: '',
                        campus: undefined,
                        tag: '',
                        page: 1,
                      }}
                    >
                      Browse Marketplace
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          </article>

          <aside className="space-y-5 lg:sticky lg:top-24">
            <nav
              aria-label="In this guide"
              className="flyer-paper p-5"
            >
              <h2 className="font-display text-sm font-bold text-[#330066]">
                In this guide
              </h2>
              <ul className="mt-3 space-y-2 border-t border-[#E2DAEE] pt-3">
                {guide.sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="block rounded-md px-2 py-1 text-xs leading-snug font-medium text-[#4B3D60] transition-colors duration-150 hover:bg-[#F2EFF7] hover:text-[#330066]"
                    >
                      {section.heading}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <nav
              aria-label="Other student guides"
              className="flyer-paper p-5"
            >
              <h2 className="font-display text-sm font-bold text-[#330066]">
                Student Guides
              </h2>
              <ul className="mt-3 space-y-2 border-t border-[#E2DAEE] pt-3">
                {STUDENT_GUIDES.map((item) => {
                  const isCurrent = item.slug === guide.slug
                  return (
                    <li key={item.slug}>
                      <Link
                        to="/guides/$slug"
                        params={{ slug: item.slug }}
                        className={`block rounded-lg px-2.5 py-2 transition-colors duration-150 ${
                          isCurrent
                            ? 'bg-[#F2EFF7] text-[#330066]'
                            : 'text-[#1B112B] hover:bg-[#FAF9FC] hover:text-[#330066]'
                        }`}
                      >
                        <span className="block text-xs leading-snug font-bold">
                          {item.cardTitle}
                        </span>
                        <span className="mt-0.5 block font-mono text-xs text-[#4B3D60]">
                          {item.readTime}
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
              <div className="mt-3 border-t border-[#E2DAEE] pt-3">
                <Link
                  to="/guides"
                  search={{ topic: undefined }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#330066] hover:underline"
                >
                  <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                  All guides
                </Link>
              </div>
            </nav>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  )
}
