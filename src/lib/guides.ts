export type GuideTopicId = 'career' | 'finance' | 'student-life'
export type GuideSlug = 'portfolio' | 'pricing' | 'time'

export interface GuideTopic {
  id: GuideTopicId
  label: string
  description: string
}

export interface GuideTier {
  name: string
  price: string
  summary: string
}

export interface GuideSection {
  id: string
  heading: string
  paragraphs: string[]
  bullets?: string[]
  tip?: {
    title: string
    body: string
  }
  tiers?: GuideTier[]
}

export interface StudentGuide {
  slug: GuideSlug
  topic: GuideTopicId
  topicLabel: string
  title: string
  cardTitle: string
  subtitle: string
  summary: string
  readTime: string
  updatedLabel: string
  cover:
    | { kind: 'image'; src: string; alt: string }
    | { kind: 'plate'; heading: string; sublabel: string }
  intro?: string
  sections: GuideSection[]
  cta: {
    heading: string
    guestDescription: string
    memberDescription: string
    primaryMemberLabel: string
    primaryMemberTo: '/gigs/new' | '/marketplace'
    primaryGuestLabel: string
    primaryGuestTo: '/register' | '/marketplace'
  }
}

export interface MarketplaceDisciplineLink {
  label: string
  tag: 'Programming' | 'Design' | 'Writing' | 'Tutor'
  description: string
}

export const GUIDE_TOPICS: GuideTopic[] = [
  {
    id: 'career',
    label: 'Career Development',
    description:
      'Turn university coursework, club deliverables, and personal projects into samples that earn trust.',
  },
  {
    id: 'finance',
    label: 'Financial Tips',
    description:
      'Scope deliverables clearly, estimate hourly effort, and set fair student rates.',
  },
  {
    id: 'student-life',
    label: 'Student Life',
    description:
      'Manage active orders cleanly alongside lectures, midterms, and final exams.',
  },
]

export const MARKETPLACE_DISCIPLINE_LINKS: MarketplaceDisciplineLink[] = [
  {
    label: 'Programming & Tech',
    tag: 'Programming',
    description: 'Web fixes, scripts, and coursework prototypes',
  },
  {
    label: 'Graphics & Design',
    tag: 'Design',
    description: 'Posters, UI mockups, and student event branding',
  },
  {
    label: 'Writing & Proofreading',
    tag: 'Writing',
    description: 'Formatting, editing, and bilingual copy',
  },
  {
    label: 'Education & Tutoring',
    tag: 'Tutor',
    description: 'Peer study sessions and exam prep',
  },
]

export const STUDENT_GUIDES: StudentGuide[] = [
  {
    slug: 'portfolio',
    topic: 'career',
    topicLabel: 'Career Development',
    title: 'How to Build a Freelance Portfolio While Studying',
    cardTitle: 'How to build a freelance portfolio while studying',
    subtitle:
      'Turn real university coursework, student association projects, and focused personal builds into portfolio samples that peers can trust before hiring.',
    summary:
      'Show concrete coursework samples, clear scope limits (word counts, revision caps), and realistic turnaround times.',
    readTime: '5 min read',
    updatedLabel: 'STEP Editorial',
    cover: {
      kind: 'image',
      src: '/images/guide_portfolio.jpg',
      alt: 'UiTM student working on a laptop to prepare portfolio samples',
    },
    sections: [
      {
        id: 'turn-assignments-into-case-studies',
        heading: '1. Turn Class Assignments into Case Studies',
        paragraphs: [
          'Do not let strong semester assignments sit unused in your downloads folder. A programming lab, UI prototype, or technical report can become a clear proof sample for campus buyers.',
        ],
        bullets: [
          'Show a clean before-and-after view of your code, layout, or document formatting.',
          'Write two or three sentences explaining the exact problem the work solved.',
          'Upload polished screenshots or link public repositories directly inside your STEP flyer and profile bio.',
        ],
      },
      {
        id: 'work-with-student-clubs',
        heading: '2. Design or Develop for Student Clubs',
        paragraphs: [
          'Student associations and faculty clubs regularly need event posters, social media kits, registration forms, and quick landing pages.',
          'Volunteering or taking small starter commissions for your faculty club gives you real deliverables made under actual deadlines and revision feedback.',
        ],
        tip: {
          title: 'Practical starter move',
          body: 'Two or three real event posters, a slide deck, or a club microsite is usually enough to replace generic placeholder art with authentic student samples on your first STEP flyer.',
        },
      },
      {
        id: 'build-personal-side-projects',
        heading: '3. Build Personal Side Projects',
        paragraphs: [
          'If you have not had a paid buyer yet, create your own brief. Redesign a local campus café menu, build a semester GPA calculator, or package a clean study-timetable template.',
          'Self-initiated samples show initiative, consistency, and clear craft—qualities student buyers look for when comparing listings.',
        ],
      },
      {
        id: 'keep-it-organized',
        heading: '4. Keep It Organized and Relevant',
        paragraphs: [
          'Clarity beats volume. Pick your three to five strongest pieces that match the exact gig you are offering, keep descriptions concise, and list the tools or languages you actually used.',
        ],
      },
    ],
    cta: {
      heading: 'Ready to pin your first flyer?',
      memberDescription:
        'Publish a focused service flyer with clear deliverables and a cover sample on UiTM STEP.',
      guestDescription:
        'Verify your 10-digit @student.uitm.edu.my email to open your student seller profile.',
      primaryMemberLabel: 'Create a Service Flyer',
      primaryMemberTo: '/gigs/new',
      primaryGuestLabel: 'Register with Student ID',
      primaryGuestTo: '/register',
    },
  },
  {
    slug: 'pricing',
    topic: 'finance',
    topicLabel: 'Financial Tips',
    title: "Pricing Your First Gig: A Student's Guide",
    cardTitle: "Pricing your first gig: A student's guide",
    subtitle:
      'Anchor student-friendly rates clearly with explicit scope, revision caps, and fair compensation for your study hours.',
    summary:
      'Anchor rates to peer budgets while keeping deliverables, turnaround time, and revision limits explicit before payment.',
    readTime: '4 min read',
    updatedLabel: 'STEP Editorial',
    cover: {
      kind: 'plate',
      heading: 'Pricing 101',
      sublabel: 'Student Rate Guide',
    },
    intro:
      'Setting your first rate can feel like guesswork. Price too high without samples and buyers hesitate; price too low and you burn out mid-semester. A structured scope keeps both sides clear before checkout.',
    sections: [
      {
        id: 'research-the-marketplace',
        heading: '1. Research Active Listings on STEP',
        paragraphs: [
          'Before picking a figure, browse active student flyers in your category on the marketplace.',
        ],
        bullets: [
          'Compare what peer sellers include at similar price points across campuses.',
          'Check deliverable specifics such as page counts, file formats, or source files.',
          'Anchor near the peer average while making your exact output easier to understand.',
        ],
      },
      {
        id: 'calculate-cost-of-time',
        heading: '2. Calculate Your Cost of Time',
        paragraphs: [
          'Your hours between lectures and labs have real value. Estimate the active time a task takes—including setup, edits, and messaging—before locking in a price.',
          'For example, if you aim for roughly RM 20/hour and a web fix or prototype takes 10 active hours, price the work around RM 200 and keep buffer time for one or two revision rounds.',
        ],
      },
      {
        id: 'define-clear-packages',
        heading: '3. Scope Clear Deliverables by Price Point',
        paragraphs: [
          'Even on a single-price flyer, think in clear scope tiers so buyers know what is covered before placing an order:',
        ],
        tiers: [
          {
            name: 'Focused Task',
            price: 'RM 50',
            summary:
              'Single deliverable, standard export format, and one clear revision pass.',
          },
          {
            name: 'Standard Scope',
            price: 'RM 120',
            summary:
              'Multi-screen or multi-page work, faster turnaround, and editable working files.',
          },
          {
            name: 'Full Package',
            price: 'RM 250',
            summary:
              'End-to-end deliverable with full source files, documentation, and handover support.',
          },
        ],
      },
      {
        id: 'build-trust-first',
        heading: '4. Build Trust First, Scale Later',
        paragraphs: [
          'When your profile is brand new with zero completed reviews, starting with a smaller, tightly scoped RM 20–RM 50 offer lowers risk for fellow students. Once you earn verified ratings from completed orders, raise your rates to match demand.',
        ],
      },
    ],
    cta: {
      heading: 'Ready to set your rate?',
      memberDescription:
        'Check peer listings on the marketplace or publish a tightly scoped gig from your studio.',
      guestDescription:
        'Create your verified student account or explore current rates across all 34 campuses.',
      primaryMemberLabel: 'Create a Service Flyer',
      primaryMemberTo: '/gigs/new',
      primaryGuestLabel: 'Browse Marketplace',
      primaryGuestTo: '/marketplace',
    },
  },
  {
    slug: 'time',
    topic: 'student-life',
    topicLabel: 'Student Life',
    title: 'Time Management: Freelancing and Finals',
    cardTitle: 'Time Management: Freelancing and Finals',
    subtitle:
      'Protect your CGPA while fulfilling student orders through realistic turnaround windows, clear chat updates, and exam-week pauses.',
    summary:
      'Pause listings during exam weeks and agree on realistic campus delivery windows inside on-platform chat.',
    readTime: '6 min read',
    updatedLabel: 'STEP Editorial',
    cover: {
      kind: 'image',
      src: '/images/guide_time.jpg',
      alt: 'UiTM student organizing coursework deadlines alongside freelance orders',
    },
    intro:
      'Earning side income on campus only works when your coursework stays on track. When midterms and finals arrive, simple guardrails protect both your grades and your seller rating.',
    sections: [
      {
        id: 'set-realistic-deadlines',
        heading: '1. Set Realistic Delivery Deadlines',
        paragraphs: [
          'A 24-hour turnaround that feels easy in week three can break down during lab submissions or test week.',
          'Edit your gig description during busy weeks to state a 5-to-7-day delivery window. Buyers on UiTM STEP are fellow students who share the same academic calendar and respect honest timelines.',
        ],
      },
      {
        id: 'block-study-vs-work',
        heading: '2. Block Out Study vs. Work Hours',
        paragraphs: [
          'Context-switching between revision notes and client edits slows both down. Avoid trying to fulfill deliverables in the middle of lectures or late-night exam cramming.',
          'Reserve weekday evenings for coursework and assign predictable blocks—such as Saturday mornings—to complete active orders cleanly.',
        ],
      },
      {
        id: 'communicate-early',
        heading: '3. Communicate Early in On-Platform Chat',
        paragraphs: [
          'If an assignment deadline shifts unexpectedly, open your thread in STEP Chat right away and tell the buyer before the agreed delivery date.',
          'Keeping all timeline updates and campus meetup arrangements inside on-platform chat creates a clear record if anything ever needs review.',
        ],
        tip: {
          title: 'Keep agreements on STEP',
          body: 'Confirm file formats, revision rounds, and campus handover spots inside STEP Chat rather than moving to external messaging apps.',
        },
      },
      {
        id: 'pause-gigs-during-exams',
        heading: '4. Pause Gigs When Exams Peak',
        paragraphs: [
          'Degree progress always comes first. In your Seller Dashboard, switch any active flyer to inactive whenever finals approach so new orders cannot come in while you study—then switch it back to active once your last paper is done.',
        ],
      },
    ],
    cta: {
      heading: 'Stay in control of your semester',
      memberDescription:
        'Manage active vs. paused flyers from your dashboard or browse open campus services.',
      guestDescription:
        'Explore active student flyers across UiTM campuses or sign up with your student email.',
      primaryMemberLabel: 'Browse Marketplace',
      primaryMemberTo: '/marketplace',
      primaryGuestLabel: 'Browse Marketplace',
      primaryGuestTo: '/marketplace',
    },
  },
]

export function getGuideBySlug(slug: string): StudentGuide | undefined {
  return STUDENT_GUIDES.find((guide) => guide.slug === slug)
}

export function filterGuidesByTopic(topic?: string): StudentGuide[] {
  if (!topic || topic === 'all') {
    return STUDENT_GUIDES
  }
  const normalized = topic.trim().toLowerCase()
  const matched = STUDENT_GUIDES.filter((guide) => guide.topic === normalized)
  return matched.length > 0 ? matched : STUDENT_GUIDES
}

export function getOtherGuides(slug: GuideSlug): StudentGuide[] {
  return STUDENT_GUIDES.filter((guide) => guide.slug !== slug)
}
