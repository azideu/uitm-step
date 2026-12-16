import { createFileRoute, Link } from '@tanstack/react-router'
import { ChevronDown, HelpCircle, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'

export const Route = createFileRoute('/faq')({
  component: FaqPage,
})

type FaqCategoryId =
  | 'all'
  | 'general'
  | 'account'
  | 'services'
  | 'ordering'
  | 'chat'
  | 'payment'
  | 'handover'
  | 'support'
  | 'safety'

interface FaqItem {
  id: string
  category: Exclude<FaqCategoryId, 'all'>
  question: string
  answer: string
}

const FAQ_CATEGORIES: ReadonlyArray<{ id: FaqCategoryId; label: string }> = [
  { id: 'all', label: 'All Topics' },
  { id: 'general', label: 'General' },
  { id: 'account', label: 'Account' },
  { id: 'services', label: 'Services' },
  { id: 'ordering', label: 'Ordering' },
  { id: 'chat', label: 'Chat' },
  { id: 'payment', label: 'Payment' },
  { id: 'handover', label: 'Handover' },
  { id: 'support', label: 'Support' },
  { id: 'safety', label: 'Safety' },
]

const FAQ_CATEGORY_LABELS: Record<Exclude<FaqCategoryId, 'all'>, string> = {
  general: 'General',
  account: 'Account',
  services: 'Services',
  ordering: 'Ordering',
  chat: 'Chat',
  payment: 'Payment',
  handover: 'Handover',
  support: 'Support',
  safety: 'Safety',
}

const FAQ_ITEMS: ReadonlyArray<FaqItem> = [
  {
    id: 'what-is-step',
    category: 'general',
    question: 'What is UiTM STEP?',
    answer:
      'UiTM STEP (Student Talent Exchange Platform) is a peer-to-peer talent marketplace built exclusively for verified Universiti Teknologi MARA students across all 34 campuses in Malaysia. Students can offer their skills or hire peers for academic, creative, technical, and tutoring tasks priced in MYR (RM).',
  },
  {
    id: 'is-it-free',
    category: 'general',
    question: 'Is UiTM STEP free to join and browse?',
    answer:
      'Yes. Creating a verified student account, publishing gig flyers, browsing listings across campuses, and messaging peers on the platform are free for UiTM students.',
  },
  {
    id: 'who-can-register',
    category: 'account',
    question: 'Who can register and sign in?',
    answer:
      'Registration is strictly restricted to active UiTM students using a valid 10-digit @student.uitm.edu.my email address. New accounts must complete 6-digit OTP verification before posting gigs, placing orders, or chatting.',
  },
  {
    id: 'edit-profile',
    category: 'account',
    question: 'Can I update my campus, bio, or profile photo later?',
    answer:
      'Yes. Visit Profile Settings (/profile) anytime to update your display name, switch between the 34 UiTM branch campuses, edit your bio, upload a new avatar (up to 5 MB), or change your password.',
  },
  {
    id: 'what-services',
    category: 'services',
    question: 'What kinds of services can students offer?',
    answer:
      'Students offer digital, creative, technical, and tutoring services across categories such as Tech / Programming, Creative / Design, Writing / Translation, Education / Tutoring, and Admin / Data Entry. You can pause or resume any listing from your Dashboard.',
  },
  {
    id: 'prohibited-listings',
    category: 'services',
    question: 'Are any listings or services restricted?',
    answer:
      'Yes. Illegal services, misleading or plagiarized portfolios, off-platform solicitation designed to evade safety rules, and abusive content are prohibited. Moderators may deactivate non-compliant gigs and suspend offending accounts.',
  },
  {
    id: 'campus-filter',
    category: 'ordering',
    question: 'How does "Your Campus" vs "All Campuses" filtering work?',
    answer:
      'On the Marketplace, "Your Campus" prioritizes student sellers at your home UiTM branch for easy in-person meetups. Switching to "All Campuses" opens listings from all 34 UiTM campuses nationwide for remote digital delivery. If your campus has no matches for a search, UiTM STEP automatically falls back to nationwide results.',
  },
  {
    id: 'order-stages',
    category: 'ordering',
    question: 'What are the order stages after I hire a student?',
    answer:
      'Every order moves through four transparent stages: Pending (order created), Paid (payment reference recorded via STEP-Pay), Delivered (seller marks work delivered), and Complete (buyer confirms receipt and unlocks a 1–5 star review). Pending orders can be cancelled before payment is completed.',
  },
  {
    id: 'self-order-guard',
    category: 'ordering',
    question: 'Why cannot I order my own gig or place duplicate active orders?',
    answer:
      'UiTM STEP prevents self-orders and duplicate active (Pending or Paid) orders on the same listing so reviews remain genuine and active work stays unambiguous.',
  },
  {
    id: 'why-on-platform-chat',
    category: 'chat',
    question: 'Why should we keep conversations inside UiTM STEP chat?',
    answer:
      'On-platform chat keeps deliverables, revision notes, and campus meetup times tied directly to your active order. Our chat workspace also shows an inline safety warning if a message contains external links, phone numbers, or off-platform messaging handles.',
  },
  {
    id: 'how-payment-works',
    category: 'payment',
    question: 'How does STEP-Pay checkout work?',
    answer:
      'When you proceed to checkout on a Pending order, STEP-Pay lets you select an FPX bank or Malaysian eWallet channel and records a traceable STEP-TXN-* transaction reference tied to your order, advancing the order to Paid.',
  },
  {
    id: 'missing-delivery',
    category: 'payment',
    question: 'What if a seller does not deliver after an order is Paid?',
    answer:
      'First follow up inside on-platform chat using the active order bar. If the seller remains unresponsive or you suspect fraud or fake payment proof, submit an infraction report directly from chat or the user’s public profile so administrators can review the order and intervene.',
  },
  {
    id: 'campus-vs-remote',
    category: 'handover',
    question: 'Are deliverables handed over online or in person?',
    answer:
      'Both work depending on the service. Digital deliverables (code, slides, design files, proofreading) are easily handled across all 34 campuses via chat, while physical or in-person tutoring sessions can be arranged at your shared campus.',
  },
  {
    id: 'submit-feedback',
    category: 'support',
    question: 'How do I share feedback, suggestions, or general issues?',
    answer:
      'Use the Feedback page (/feedback) to submit a Complaint, Suggestion, or Compliment. Signed-in students have their name, email, and campus prefilled, and moderators review incoming entries in the admin feedback inbox.',
  },
  {
    id: 'report-vs-feedback',
    category: 'support',
    question: 'Should I use Report User or Feedback for an order dispute?',
    answer:
      'Use the Report User dialog inside Chat or on a student’s public profile for user-specific misconduct (scam, fake payment proof, non-delivery, harassment), and track its review status from your Profile page. Use /feedback for platform suggestions, compliments, or general support inquiries.',
  },
  {
    id: 'ban-appeals',
    category: 'safety',
    question: 'What happens if an account is suspended, and can it be appealed?',
    answer:
      'Suspended accounts have their active gigs deactivated immediately and are routed to /banned upon sign-in. A suspended student can submit a one-time appeal explaining the situation for administrator review.',
  },
  {
    id: 'data-privacy',
    category: 'safety',
    question: 'How is my student information protected?',
    answer:
      'Passwords are hashed with bcrypt, sessions use HttpOnly cookies, and private chat messages, reports, and feedback are visible only to authorized participants and platform moderators. See our Privacy Policy (/privacy) for full details.',
  },
]

function FaqPage() {
  const { currentUser } = Route.useRouteContext()
  const [activeCategory, setActiveCategory] = useState<FaqCategoryId>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({
    'what-is-step': true,
  })

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return FAQ_ITEMS.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) {
        return false
      }
      if (!q) return true
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        FAQ_CATEGORY_LABELS[item.category].toLowerCase().includes(q)
      )
    })
  }, [activeCategory, searchQuery])

  function toggleItem(id: string) {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />

      <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 py-10 sm:px-6 lg:px-10">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#330066]">
            Frequently Asked Questions
          </h1>
          <p className="mt-2 text-sm text-[#4B3D60]">
            Answers on UiTM student verification, campus filtering, order
            stages, STEP-Pay settlement, and trust &amp; safety.
          </p>
        </div>

        {/* Search + Category Filters */}
        <div className="mt-7 space-y-4">
          <div className="relative max-w-lg">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#65577B]"
              aria-hidden="true"
            />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search questions across all topics..."
              aria-label="Search FAQ"
              className="h-10 bg-white pr-9 pl-10 text-sm text-[#14111D]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded p-1 text-[#65577B] hover:bg-[#F2EFF7] hover:text-[#330066]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="FAQ topic filters"
          >
            {FAQ_CATEGORIES.map((cat) => {
              const selected = activeCategory === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    selected
                      ? 'border-[#330066] bg-[#330066] text-white'
                      : 'border-[#DCD3EC] bg-white text-[#4B3D60] hover:border-[#330066]/40 hover:text-[#330066]'
                  }`}
                >
                  {cat.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Accordion List */}
        <section className="mt-6 overflow-hidden rounded-xl border border-[#DCD3EC] bg-white shadow-[0_12px_26px_-10px_rgba(27,17,43,0.08)]">
          {filteredItems.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <HelpCircle
                className="mx-auto h-9 w-9 text-[#C7B9DF]"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-semibold text-[#14111D]">
                No FAQ entries match &ldquo;{searchQuery}&rdquo;.
              </p>
              <p className="mt-1 text-xs text-[#65577B]">
                Try another keyword or reset your topic filter.
              </p>
              <div className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('')
                    setActiveCategory('all')
                  }}
                  className="rounded-full border-[#330066] px-4 text-xs font-bold text-[#330066] hover:bg-[#F2EFF7]"
                >
                  Reset search
                </Button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[#E5DFEF]">
              {filteredItems.map((item) => {
                const isOpen = Boolean(openIds[item.id])
                return (
                  <div key={item.id} className="px-5 py-4 sm:px-7">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${item.id}`}
                      onClick={() => toggleItem(item.id)}
                      className="flex w-full cursor-pointer items-start justify-between gap-4 text-left focus-visible:outline-[#330066]"
                    >
                      <div className="space-y-1.5">
                        <Badge
                          variant="outline"
                          className="border-[#DCD3EC] bg-[#FAF9FC] text-xs font-semibold text-[#330066]"
                        >
                          {FAQ_CATEGORY_LABELS[item.category]}
                        </Badge>
                        <h2 className="text-base font-bold text-[#14111D]">
                          {item.question}
                        </h2>
                      </div>
                      <ChevronDown
                        className={`mt-1 h-5 w-5 shrink-0 text-[#330066] transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    {isOpen && (
                      <div
                        id={`faq-panel-${item.id}`}
                        className="mt-3 max-w-[70ch] text-sm leading-relaxed text-[#4B3D60]"
                      >
                        {item.answer}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* Quiet Support Strip */}
        <section className="mt-8 flex flex-col justify-between gap-4 rounded-xl border border-[#DCD3EC] bg-white p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-lg font-bold text-[#330066]">
              Still need help?
            </h2>
            <p className="mt-1 text-xs text-[#4B3D60]">
              Send a suggestion, complaint, or support note directly to our
              team, or review the order flow guide.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild className="rounded-full px-5 text-xs font-bold">
              <Link to="/feedback">Send Feedback</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-full border-[#DCD3EC] px-5 text-xs font-semibold text-[#330066]"
            >
              <Link to="/how-it-works">How It Works</Link>
            </Button>
          </div>
        </section>

        <Separator className="my-4 bg-transparent" />
      </main>

      <Footer />
    </div>
  )
}
