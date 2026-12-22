import { useQueryClient } from '@tanstack/react-query'
import {
  createFileRoute,
  Link,
  redirect,
  useNavigate,
  useRouter,
} from '@tanstack/react-router'
import { CheckCircle2, Loader2, Mail, RotateCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { z } from 'zod'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import {
  getPendingVerification,
  resendStudentOtp,
  verifyStudentOtp,
} from '../server/auth'

const verifySearchSchema = z.object({
  email: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/verify-email')({
  validateSearch: (search) => verifySearchSchema.parse(search),
  beforeLoad: ({ context }) => {
    const user = context.currentUser
    if (!user || !user.isVerified) return
    if (user.role === 'banned') {
      throw redirect({ to: '/banned' })
    }
    if (user.campus.trim() === '') {
      throw redirect({ to: '/complete-registration' })
    }
    if (user.role === 'admin') {
      throw redirect({ to: '/admin', search: { tab: undefined } })
    }
    throw redirect({
      to: '/marketplace',
      search: { search: '', campus: undefined, tag: '', page: 1 },
    })
  },
  loader: () => getPendingVerification(),
  component: VerifyEmailPage,
})

function VerifyEmailPage() {
  const { currentUser } = Route.useRouteContext()
  const search = Route.useSearch()
  const pending = Route.useLoaderData()
  const router = useRouter()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const initialEmail =
    pending.email || search.email?.trim().toLowerCase() || ''

  const [email, setEmail] = useState(initialEmail)
  const [editingEmail, setEditingEmail] = useState(!initialEmail)
  const [devOtp, setDevOtp] = useState<string | null>(pending.devOtp)
  const [otp, setOtp] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [cooldownSeconds, setCooldownSeconds] = useState(0)

  useEffect(() => {
    if (cooldownSeconds <= 0) return
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldownSeconds])

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault()
    const targetEmail = email.trim().toLowerCase()
    if (!targetEmail) {
      setError('Enter your @student.uitm.edu.my email address.')
      return
    }
    if (otp.length !== 6) {
      setError('Enter the 6-digit verification code.')
      return
    }

    setError(null)
    setStatusMessage(null)
    setIsSubmitting(true)
    try {
      const res = await verifyStudentOtp({
        data: { email: targetEmail, otp },
      })
      if (!res.ok) {
        setError(res.error)
        return
      }
      queryClient.clear()
      await router.invalidate()
      if (res.user.role === 'banned') {
        await navigate({ to: '/banned' })
      } else if (res.user.campus.trim() === '') {
        await navigate({ to: '/complete-registration' })
      } else if (res.user.role === 'admin') {
        await navigate({ to: '/admin', search: { tab: undefined } })
      } else {
        await navigate({
          to: '/marketplace',
          search: { search: '', campus: undefined, tag: '', page: 1 },
        })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleResend() {
    const targetEmail = email.trim().toLowerCase()
    if (!targetEmail) {
      setError('Enter your @student.uitm.edu.my email before requesting a code.')
      setEditingEmail(true)
      return
    }

    setError(null)
    setStatusMessage(null)
    setIsResending(true)
    try {
      const res = await resendStudentOtp({ data: { email: targetEmail } })
      if (!res.ok) {
        setError(res.error)
        return
      }
      setEmail(res.email)
      setEditingEmail(false)
      if (res.devOtp) {
        setDevOtp(res.devOtp)
      }
      setOtp('')
      setCooldownSeconds(30)
      setStatusMessage('A new 6-digit code was issued.')
    } finally {
      setIsResending(false)
    }
  }

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-12">
        <div className="flyer-paper p-8">
          <span aria-hidden="true" className="tape-pin-left" />
          <span aria-hidden="true" className="tape-pin-right" />

          <h1 className="font-display text-2xl font-bold text-[#330066]">
            Verify Your Student Email
          </h1>
          <p className="mt-1 text-xs text-[#4B3D60]">
            Enter the 6-digit verification code for your{' '}
            <span className="font-mono">@student.uitm.edu.my</span> account.
          </p>

          {error && (
            <Alert
              variant="destructive"
              aria-live="polite"
              className="mt-4 border-rose-300 bg-rose-50 text-rose-800"
            >
              <AlertDescription className="text-xs font-medium text-rose-800">
                {error}
              </AlertDescription>
            </Alert>
          )}

          {statusMessage && (
            <Alert
              aria-live="polite"
              className="mt-4 border-[#0F7B5F]/30 bg-[#F1F8F5] text-[#0B5E48]"
            >
              <CheckCircle2 className="h-4 w-4 text-[#0B5E48]" />
              <AlertDescription className="text-xs font-medium text-[#0B5E48]">
                {statusMessage}
              </AlertDescription>
            </Alert>
          )}

          {devOtp && (
            <Alert className="mt-4 border-[#DCD3EC] bg-[#F2EFF7]">
              <AlertDescription className="text-xs text-[#330066]">
                Dev OTP for{' '}
                <span className="font-mono font-semibold">{email}</span>:{' '}
                <strong className="font-mono tracking-wider">{devOtp}</strong>
              </AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleVerify} className="mt-6 space-y-4">
            {editingEmail ? (
              <div>
                <Label
                  htmlFor="verify-email-input"
                  className="mb-1.5 text-xs font-bold text-[#1B112B]"
                >
                  UiTM Student Email
                </Label>
                <Input
                  id="verify-email-input"
                  type="email"
                  required
                  autoFocus={!initialEmail}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="2024123456@student.uitm.edu.my"
                  className="h-10 bg-[#F8F6FC] px-3 font-mono text-xs text-[#1B112B]"
                />
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-[#DCD3EC] bg-[#F8F6FC] px-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <Mail className="h-4 w-4 shrink-0 text-[#330066]" />
                  <span className="break-all font-mono text-xs font-semibold tracking-tight text-[#1B112B]">
                    {email}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingEmail(true)}
                  className="shrink-0 text-xs font-bold text-[#330066] underline underline-offset-2 hover:text-[#24004A]"
                >
                  Change email
                </button>
              </div>
            )}

            <div>
              <Label
                htmlFor="verify-otp"
                className="mb-1.5 text-xs font-bold text-[#1B112B]"
              >
                6-Digit Verification Code
              </Label>
              <Input
                id="verify-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                autoFocus={Boolean(initialEmail)}
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                }
                placeholder="000000"
                className="h-11 bg-[#F8F6FC] px-3 text-center font-mono text-lg font-bold tracking-[0.35em] text-[#1B112B]"
              />
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting || otp.length !== 6 || !email.trim()}
              className="h-11 w-full rounded-full text-sm font-bold"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSubmitting ? 'Verifying...' : 'Verify & Enter Marketplace'}
            </Button>
          </form>

          <div className="mt-4 flex items-center justify-center">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isResending || cooldownSeconds > 0}
              onClick={() => void handleResend()}
              className="text-xs font-bold text-[#330066] hover:bg-[#F2EFF7] hover:text-[#24004A]"
            >
              {isResending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RotateCw className="h-3.5 w-3.5" />
              )}
              {cooldownSeconds > 0
                ? `Resend available in ${cooldownSeconds}s`
                : 'Resend 6-digit code'}
            </Button>
          </div>

          <p className="mt-5 text-center text-xs text-[#4B3D60]">
            <Link to="/login" className="font-bold text-[#330066] underline">
              Back to sign in
            </Link>
            {' · '}
            <Link to="/register" className="font-bold text-[#330066] underline">
              Register a new account
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  )
}
