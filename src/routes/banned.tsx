import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import {
  createFileRoute,
  Link,
  useNavigate,
  useRouter,
} from '@tanstack/react-router'
import {
  AlertCircle,
  Clock,
  Loader2,
  LogOut,
  Send,
  ShieldAlert,
  XCircle,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { getMyBanStatus, submitBanAppeal } from '../server/appeals'
import { logoutStudent } from '../server/auth'

export const Route = createFileRoute('/banned')({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData({
      queryKey: ['my-ban-status', context.currentUser?.userId ?? null],
      queryFn: () => getMyBanStatus(),
    })
  },
  component: BannedPage,
})

function formatAppealDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-MY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function BannedShell({
  children,
  showSignOut,
  onSignOut,
  signingOut,
}: {
  children: React.ReactNode
  showSignOut: boolean
  onSignOut: () => void
  signingOut: boolean
}) {
  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <header className="fixed inset-x-0 top-0 z-40 h-16 border-b border-[#4F1A85]/60 bg-[#330066] text-white shadow-[0_6px_20px_-8px_rgba(20,17,29,0.35)]">
        <div className="mx-auto flex h-full max-w-[1344px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/STEP.svg"
              alt="UiTM STEP mark"
              className="h-10 w-10 shrink-0 object-contain"
            />
            <span className="font-brand text-xl font-bold tracking-tight text-white">
              UiTM STEP
            </span>
          </div>

          {showSignOut ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={signingOut}
              onClick={onSignOut}
              className="rounded-full border-white/35 bg-transparent px-4 text-xs font-semibold text-white hover:border-white hover:bg-white/15 hover:text-white focus-visible:outline-[#FFD700]"
            >
              {signingOut ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LogOut className="h-3.5 w-3.5" />
              )}
              Sign out
            </Button>
          ) : (
            <Button
              asChild
              variant="secondary"
              size="sm"
              className="rounded-full px-4 text-xs font-bold"
            >
              <Link to="/login">Sign in</Link>
            </Button>
          )}
        </div>
      </header>
      <div aria-hidden="true" className="h-16 shrink-0" />

      <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-10 sm:px-6 sm:py-14">
        {children}
      </main>
    </div>
  )
}

function BannedPage() {
  const { currentUser } = Route.useRouteContext()
  const router = useRouter()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data } = useSuspenseQuery({
    queryKey: ['my-ban-status', currentUser?.userId ?? null],
    queryFn: () => getMyBanStatus(),
  })

  const [content, setContent] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    if (data.status === 'unauthenticated') {
      void navigate({ to: '/login', replace: true })
    } else if (data.status === 'not_banned') {
      if (data.role === 'admin') {
        void navigate({ to: '/admin', search: { tab: undefined }, replace: true })
      } else {
        void navigate({
          to: '/dashboard',
          search: { mode: undefined, search: undefined, status: undefined },
          replace: true,
        })
      }
    }
  }, [data, navigate])

  const submitMutation = useMutation({
    mutationFn: (appealText: string) =>
      submitBanAppeal({ data: { content: appealText } }),
    onSuccess: async (res) => {
      if (res.ok) {
        setContent('')
        setValidationError(null)
        await queryClient.invalidateQueries({ queryKey: ['my-ban-status'] })
      }
    },
  })

  async function handleSignOut() {
    setSigningOut(true)
    await logoutStudent()
    await queryClient.clear()
    await router.invalidate()
    await navigate({ to: '/' })
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = content.trim()
    if (trimmed.length < 10) {
      setValidationError(
        'Please explain your appeal in at least 10 characters before submitting.',
      )
      return
    }
    setValidationError(null)
    submitMutation.mutate(trimmed)
  }

  if (data.status !== 'banned') {
    return (
      <BannedShell
        showSignOut={data.status !== 'unauthenticated'}
        onSignOut={handleSignOut}
        signingOut={signingOut}
      >
        <section className="w-full rounded-xl border border-[#DCD3EC] bg-white p-6 text-center shadow-[0_12px_26px_-10px_rgba(27,17,43,0.1)] sm:p-10">
          <h1 className="font-display text-2xl font-bold text-[#330066]">
            {data.status === 'unauthenticated'
              ? 'Sign in to check account status'
              : 'Account is active'}
          </h1>
          <p className="mt-2 text-sm text-[#4B3D60]">
            {data.status === 'unauthenticated'
              ? 'Redirecting you to the UiTM STEP sign-in page.'
              : 'Your account is in good standing. Redirecting to your workspace.'}
          </p>
          <div className="mt-6 flex justify-center">
            {data.status === 'unauthenticated' ? (
              <Button asChild className="rounded-full px-6 font-bold">
                <Link to="/login">Go to Sign In</Link>
              </Button>
            ) : data.role === 'admin' ? (
              <Button asChild className="rounded-full px-6 font-bold">
                <Link to="/admin" search={{ tab: undefined }}>
                  Open Admin Console
                </Link>
              </Button>
            ) : (
              <Button asChild className="rounded-full px-6 font-bold">
                <Link
                  to="/dashboard"
                  search={{
                    mode: undefined,
                    search: undefined,
                    status: undefined,
                  }}
                >
                  Open Dashboard
                </Link>
              </Button>
            )}
          </div>
        </section>
      </BannedShell>
    )
  }

  const { user, appeal } = data
  const charCount = content.trim().length

  return (
    <BannedShell
      showSignOut={true}
      onSignOut={handleSignOut}
      signingOut={signingOut}
    >
      <section className="w-full rounded-xl border border-[#DCD3EC] bg-white p-6 shadow-[0_12px_26px_-10px_rgba(27,17,43,0.1)] sm:p-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-[#BE123C]">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#14111D] sm:text-3xl">
              Account Suspended
            </h1>
            <p className="mt-1 text-sm text-[#4B3D60]">
              <span className="font-semibold text-[#14111D]">{user.name}</span>
              {' · '}
              <span className="font-mono text-xs text-[#330066] tabular-nums">
                {user.studentId}
              </span>
              {' · '}
              <span>{user.campusShort}</span>
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-lg border border-[#E5DFEF] bg-[#FAF9FC] p-4 sm:p-5">
          <h2 className="text-sm font-bold text-[#14111D]">
            What this suspension means
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4B3D60]">
            Your UiTM STEP account has been suspended by an administrator for
            violating platform trust &amp; safety rules (such as suspected scam
            activity, invalid payment proof, harassment, or repeated
            non-delivery).
          </p>
          <p className="mt-2.5 flex items-center gap-2 text-xs font-semibold text-[#BE123C]">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            All active gig listings under your profile have been deactivated and
            hidden from the marketplace.
          </p>
        </div>

        <Separator className="my-7 bg-[#E5DFEF]" />

        {!appeal ? (
          <div>
            <h2 className="font-display text-xl font-bold text-[#330066]">
              Submit a One-Time Appeal
            </h2>
            <p className="mt-1 text-sm text-[#4B3D60]">
              If you believe this suspension was issued in error or the issue
              has been resolved, submit a clear statement for moderator review.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <Label
                    htmlFor="appeal-content"
                    className="text-xs font-bold text-[#1B112B]"
                  >
                    Appeal Statement
                  </Label>
                  <span className="font-mono text-xs text-[#65577B] tabular-nums">
                    {charCount}/2000
                  </span>
                </div>
                <Textarea
                  id="appeal-content"
                  rows={5}
                  maxLength={2000}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Explain the context, relevant order IDs, or steps taken to resolve the dispute..."
                  className="bg-[#FAF9FC] p-3.5 text-sm text-[#14111D]"
                />
              </div>

              {(validationError ||
                (submitMutation.data && !submitMutation.data.ok)) && (
                <Alert
                  variant="destructive"
                  className="rounded-lg border-rose-300 bg-rose-50"
                >
                  <AlertDescription className="text-xs font-semibold text-rose-800">
                    {validationError ||
                      (submitMutation.data && !submitMutation.data.ok
                        ? submitMutation.data.error
                        : '')}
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
                  ? 'Submitting Appeal...'
                  : 'Send Appeal for Review'}
              </Button>
            </form>
          </div>
        ) : appeal.status === 'pending' ? (
          <div className="rounded-lg border border-[#D8CEEA] bg-[#F4F1FA] p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#D8CEEA] bg-white text-[#330066]">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-lg font-bold text-[#330066]">
                  Appeal Under Review
                </h2>
                <p className="mt-1 text-xs text-[#4B3D60]">
                  Submitted on{' '}
                  <span className="font-mono font-semibold text-[#330066]">
                    {formatAppealDate(appeal.createdAt)}
                  </span>
                  . Moderators will review your statement and update your
                  account status here.
                </p>
              </div>
            </div>
            <div className="mt-4 rounded-md border border-[#E5DFEF] bg-white p-3.5 text-sm leading-relaxed whitespace-pre-wrap text-[#14111D]">
              {appeal.content}
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-rose-300 bg-rose-50 p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-rose-200 bg-white text-[#BE123C]">
                <XCircle className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-lg font-bold text-[#9F1239]">
                  Appeal Rejected
                </h2>
                <p className="mt-1 text-sm text-[#881337]">
                  Your final appeal submitted on{' '}
                  <span className="font-mono font-semibold">
                    {formatAppealDate(appeal.createdAt)}
                  </span>{' '}
                  was rejected. This suspension decision is permanent.
                </p>
              </div>
            </div>

            {appeal.adminNote && (
              <div className="mt-4 rounded-md border border-rose-200 bg-white p-3.5">
                <p className="text-xs font-bold text-[#9F1239]">
                  Moderator Note
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#14111D]">
                  {appeal.adminNote}
                </p>
              </div>
            )}
          </div>
        )}
      </section>
    </BannedShell>
  )
}
