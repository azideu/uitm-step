import { useMutation } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import {
  CheckCircle2,
  Clock,
  Flag,
  Loader2,
  Mail,
  MessageSquareText,
  Send,
} from 'lucide-react'
import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import {
  CAMPUS_STATES,
  formatMalaysiaPhone,
  resolveCampusValue,
  SUPPORT_EMAIL,
  UITM_CAMPUSES,
} from '../lib/uitm'
import {
  FEEDBACK_NATURES,
  type FeedbackNature,
  submitFeedback,
  submitFeedbackSchema,
} from '../server/feedback'

export const Route = createFileRoute('/feedback')({
  component: FeedbackPage,
})

function FeedbackPage() {
  const { currentUser } = Route.useRouteContext()

  const initialName = currentUser?.name ?? ''
  const initialEmail = currentUser?.email ?? ''
  const initialCampus = resolveCampusValue(currentUser?.campus)

  const [name, setName] = useState(initialName)
  const [email, setEmail] = useState(initialEmail)
  const [phone, setPhone] = useState('')
  const [campus, setCampus] = useState(initialCampus)
  const [nature, setNature] = useState<FeedbackNature | ''>('')
  const [message, setMessage] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)
  const [submittedReceipt, setSubmittedReceipt] = useState<{
    feedbackId: number
    nature: FeedbackNature
  } | null>(null)

  const submitMutation = useMutation({
    mutationFn: (payload: {
      name: string
      email: string
      phone: string
      campus: string
      nature: FeedbackNature
      message: string
    }) => submitFeedback({ data: payload }),
    onSuccess: (res) => {
      setValidationError(null)
      setSubmittedReceipt({
        feedbackId: res.feedbackId,
        nature: res.nature,
      })
      setMessage('')
      setPhone('')
      setNature('')
    },
    onError: (err) => {
      setValidationError(
        err instanceof Error
          ? err.message
          : 'Could not submit feedback. Please check your entries and try again.',
      )
    },
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const parsed = submitFeedbackSchema.safeParse({
      name,
      email,
      phone,
      campus,
      nature,
      message,
    })

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]
      setValidationError(
        firstIssue?.message ?? 'Please review all required fields.',
      )
      return
    }

    setValidationError(null)
    submitMutation.mutate(parsed.data)
  }

  function handleResetForAnother() {
    setSubmittedReceipt(null)
    setValidationError(null)
    setName(initialName)
    setEmail(initialEmail)
    setCampus(initialCampus)
  }

  const charCount = message.trim().length

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />

      <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 py-10 sm:px-6 lg:px-10">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#330066]">
            Feedback &amp; Support
          </h1>
          <p className="mt-2 text-sm text-[#4B3D60]">
            Share product suggestions, report general issues, or send feedback to
            the UiTM STEP team across all 34 campuses.
          </p>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
          {/* Form Column */}
          <section className="rounded-xl border border-[#DCD3EC] bg-white p-6 shadow-[0_12px_26px_-10px_rgba(27,17,43,0.08)] sm:p-8">
            {submittedReceipt ? (
              <div className="py-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#0F7B5F]/30 bg-[#F1F8F5] text-[#0B5E48]">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-display text-2xl font-bold text-[#14111D]">
                  Feedback Received
                </h2>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#4B3D60]">
                  Thank you for taking a moment to write in. Your entry has been
                  recorded for moderator review in the platform feedback inbox.
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-2 rounded-lg border border-[#E5DFEF] bg-[#FAF9FC] px-4 py-3 text-xs">
                  <span className="font-semibold text-[#65577B]">
                    Reference:
                  </span>
                  <span className="font-mono font-bold text-[#330066] tabular-nums">
                    #{submittedReceipt.feedbackId}
                  </span>
                  <span className="text-[#DCD3EC]">·</span>
                  <Badge
                    variant="outline"
                    className="border-[#DCD3EC] bg-white text-xs font-bold text-[#330066]"
                  >
                    {submittedReceipt.nature}
                  </Badge>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Button
                    type="button"
                    onClick={handleResetForAnother}
                    className="rounded-full px-5 text-xs font-bold"
                  >
                    Submit Another Note
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="rounded-full border-[#DCD3EC] px-5 text-xs font-semibold text-[#330066]"
                  >
                    <Link
                      to="/marketplace"
                      search={{ search: '', campus: undefined, tag: '', page: 1 }}
                    >
                      Back to Marketplace
                    </Link>
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <MessageSquareText
                    className="h-5 w-5 text-[#330066]"
                    aria-hidden="true"
                  />
                  <h2 className="font-display text-xl font-bold text-[#330066]">
                    Send Feedback
                  </h2>
                </div>
                <p className="mt-1 text-xs text-[#4B3D60]">
                  All fields are required so our moderators can verify your
                  campus context and follow up if needed.
                </p>

                <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label
                        htmlFor="fb-name"
                        className="mb-1.5 text-xs font-bold text-[#1B112B]"
                      >
                        Full Name
                      </Label>
                      <Input
                        id="fb-name"
                        required
                        minLength={2}
                        maxLength={100}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Ahmad bin Ali"
                        className="h-10 bg-[#FAF9FC] px-3 text-sm text-[#14111D]"
                      />
                    </div>

                    <div>
                      <Label
                        htmlFor="fb-email"
                        className="mb-1.5 text-xs font-bold text-[#1B112B]"
                      >
                        UiTM Student Email
                      </Label>
                      <Input
                        id="fb-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="2024123456@student.uitm.edu.my"
                        className="h-10 bg-[#FAF9FC] px-3 font-mono text-xs text-[#14111D]"
                      />
                    </div>

                    <div>
                      <Label
                        htmlFor="fb-phone"
                        className="mb-1.5 text-xs font-bold text-[#1B112B]"
                      >
                        Phone Number
                      </Label>
                      <Input
                        id="fb-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) =>
                          setPhone(formatMalaysiaPhone(e.target.value))
                        }
                        placeholder="012-345 6789"
                        className="h-10 bg-[#FAF9FC] px-3 font-mono text-xs text-[#14111D]"
                      />
                    </div>

                    <div>
                      <Label
                        htmlFor="fb-campus"
                        className="mb-1.5 text-xs font-bold text-[#1B112B]"
                      >
                        Your Campus
                      </Label>
                      <Select value={campus} onValueChange={setCampus}>
                        <SelectTrigger
                          id="fb-campus"
                          className="h-10 w-full bg-[#FAF9FC] px-3 text-sm text-[#14111D]"
                        >
                          <SelectValue placeholder="Select your UiTM campus" />
                        </SelectTrigger>
                        <SelectContent className="max-h-72">
                          {CAMPUS_STATES.map((state) => (
                            <SelectGroup key={state}>
                              <SelectLabel className="font-bold text-[#330066]">
                                {state}
                              </SelectLabel>
                              {UITM_CAMPUSES.filter((c) => c.state === state).map(
                                (c) => (
                                  <SelectItem key={c.code} value={c.value}>
                                    {c.label}
                                  </SelectItem>
                                ),
                              )}
                            </SelectGroup>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label
                      htmlFor="fb-nature"
                      className="mb-1.5 text-xs font-bold text-[#1B112B]"
                    >
                      Nature of Feedback
                    </Label>
                    <Select
                      value={nature}
                      onValueChange={(v) => setNature(v as FeedbackNature)}
                    >
                      <SelectTrigger
                        id="fb-nature"
                        className="h-10 w-full bg-[#FAF9FC] px-3 text-sm text-[#14111D]"
                      >
                        <SelectValue placeholder="Select feedback category" />
                      </SelectTrigger>
                      <SelectContent>
                        {FEEDBACK_NATURES.map((item) => (
                          <SelectItem key={item} value={item}>
                            {item}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <Label
                        htmlFor="fb-message"
                        className="text-xs font-bold text-[#1B112B]"
                      >
                        Message
                      </Label>
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          charCount >= 450 ? 'text-[#BE123C]' : 'text-[#65577B]'
                        }`}
                      >
                        {charCount}/500
                      </span>
                    </div>
                    <Textarea
                      id="fb-message"
                      rows={5}
                      maxLength={500}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Write your feedback, suggestion, or issue clearly (10–500 characters)..."
                      className="bg-[#FAF9FC] p-3.5 text-sm text-[#14111D]"
                    />
                  </div>

                  {validationError && (
                    <Alert
                      variant="destructive"
                      className="rounded-lg border-rose-300 bg-rose-50"
                    >
                      <AlertDescription className="text-xs font-semibold text-rose-800">
                        {validationError}
                      </AlertDescription>
                    </Alert>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    disabled={submitMutation.isPending}
                    className="h-11 w-full rounded-full text-sm font-bold"
                  >
                    {submitMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    {submitMutation.isPending
                      ? 'Submitting Feedback...'
                      : 'Submit Feedback'}
                  </Button>
                </form>
              </>
            )}
          </section>

          {/* Support Column */}
          <aside className="self-start rounded-xl border border-[#DCD3EC] bg-white p-6 shadow-[0_12px_26px_-10px_rgba(27,17,43,0.08)]">
            <h2 className="font-display text-lg font-bold text-[#330066]">
              Support &amp; Safety
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4B3D60]">
              Need direct assistance or dealing with an active order dispute?
              Reach our support channels below.
            </p>

            <div className="mt-5 space-y-3">
              <div className="flex items-start gap-3 rounded-lg border border-[#E5DFEF] bg-[#FAF9FC] p-3.5">
                <Mail
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#330066]"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#65577B]">
                    Support Email
                  </div>
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="mt-0.5 block truncate font-mono text-xs font-bold text-[#330066] underline underline-offset-4"
                  >
                    {SUPPORT_EMAIL}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-[#E5DFEF] bg-[#FAF9FC] p-3.5">
                <Clock
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#330066]"
                  aria-hidden="true"
                />
                <div>
                  <div className="text-xs font-semibold text-[#65577B]">
                    Typical Response Time
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-[#14111D]">
                    Within 1–3 working days
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50/70 p-3.5">
                <Flag
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#BE123C]"
                  aria-hidden="true"
                />
                <div>
                  <div className="text-xs font-bold text-[#9F1239]">
                    Urgent Order or Scam Reports
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#881337]">
                    Use the <span className="font-bold">Report</span> button in
                    Chat or on the user&apos;s public profile so moderators can
                    tie your case to the student account.
                  </p>
                </div>
              </div>
            </div>

            <Separator className="my-5 bg-[#E5DFEF]" />

            <div className="space-y-2 text-xs font-semibold">
              <Link
                to="/faq"
                className="block rounded-md px-2 py-1.5 text-[#330066] hover:bg-[#F2EFF7]"
              >
                Browse Frequently Asked Questions
              </Link>
              <Link
                to="/terms"
                className="block rounded-md px-2 py-1.5 text-[#4B3D60] hover:bg-[#F2EFF7] hover:text-[#330066]"
              >
                Terms of Service
              </Link>
              <Link
                to="/privacy"
                className="block rounded-md px-2 py-1.5 text-[#4B3D60] hover:bg-[#F2EFF7] hover:text-[#330066]"
              >
                Privacy Policy
              </Link>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  )
}
