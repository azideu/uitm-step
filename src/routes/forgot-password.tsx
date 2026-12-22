import {
  createFileRoute,
  Link,
  redirect,
  useNavigate,
} from '@tanstack/react-router'
import { CheckCircle2, Loader2, Mail, RotateCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import {
  requestPasswordReset,
  resetStudentPassword,
} from '../server/auth'

export const Route = createFileRoute('/forgot-password')({
  beforeLoad: ({ context }) => {
    const user = context.currentUser
    if (!user) return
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
  component: ForgotPasswordPage,
})

function ForgotPasswordPage() {
  const { currentUser } = Route.useRouteContext()
  const navigate = useNavigate()

  const [step, setStep] = useState<'request' | 'confirm'>('request')
  const [email, setEmail] = useState('')
  const [editingEmail, setEditingEmail] = useState(true)
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)
  const [devResetCode, setDevResetCode] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [cooldownSeconds, setCooldownSeconds] = useState(0)

  const passwordsMismatch =
    confirmPassword.length > 0 && confirmPassword !== newPassword

  useEffect(() => {
    if (cooldownSeconds <= 0) return
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldownSeconds])

  async function handleRequestCode(e: React.FormEvent) {
    e.preventDefault()
    const targetEmail = email.trim().toLowerCase()
    if (!targetEmail) {
      setError('Enter your @student.uitm.edu.my email address.')
      return
    }

    setError(null)
    setInfoMessage(null)
    setIsSubmitting(true)
    try {
      const res = await requestPasswordReset({ data: { email: targetEmail } })
      if (!res.ok) {
        setError(res.error)
        return
      }
      setEmail(res.email)
      setEditingEmail(false)
      setInfoMessage(res.message)
      setDevResetCode(res.devResetCode ?? null)
      setCode('')
      setCooldownSeconds(30)
      setStep('confirm')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleResendCode() {
    const targetEmail = email.trim().toLowerCase()
    if (!targetEmail) {
      setError('Enter your @student.uitm.edu.my email before requesting a code.')
      setEditingEmail(true)
      return
    }

    setError(null)
    setInfoMessage(null)
    setIsResending(true)
    try {
      const res = await requestPasswordReset({ data: { email: targetEmail } })
      if (!res.ok) {
        setError(res.error)
        return
      }
      setEmail(res.email)
      setEditingEmail(false)
      setInfoMessage(res.message)
      setDevResetCode(res.devResetCode ?? null)
      setCode('')
      setCooldownSeconds(30)
    } finally {
      setIsResending(false)
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault()
    const targetEmail = email.trim().toLowerCase()
    if (!targetEmail) {
      setError('Enter your @student.uitm.edu.my email address.')
      setEditingEmail(true)
      return
    }
    if (code.length !== 6) {
      setError('Enter the 6-digit reset code.')
      return
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.')
      return
    }

    setError(null)
    setIsSubmitting(true)
    try {
      const res = await resetStudentPassword({
        data: { email: targetEmail, code, newPassword },
      })
      if (!res.ok) {
        setError(res.error)
        return
      }
      await navigate({ to: '/login', search: { reset: 'success' } })
    } finally {
      setIsSubmitting(false)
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
            Reset Your Password
          </h1>
          <p className="mt-1 text-xs text-[#4B3D60]">
            {step === 'request' ? (
              <>
                Enter your verified{' '}
                <span className="font-mono">@student.uitm.edu.my</span> email to
                receive a 6-digit reset code.
              </>
            ) : (
              'Enter the 6-digit reset code and choose a new password (at least 8 characters).'
            )}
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

          {infoMessage && (
            <Alert
              aria-live="polite"
              className="mt-4 border-[#0F7B5F]/30 bg-[#F1F8F5] text-[#0B5E48]"
            >
              <CheckCircle2 className="h-4 w-4 text-[#0B5E48]" />
              <AlertDescription className="text-xs font-medium text-[#0B5E48]">
                {infoMessage}
              </AlertDescription>
            </Alert>
          )}

          {step === 'confirm' && devResetCode && (
            <Alert className="mt-4 border-[#DCD3EC] bg-[#F2EFF7]">
              <AlertDescription className="text-xs text-[#330066]">
                Dev reset code for{' '}
                <span className="font-mono font-semibold">{email}</span>:{' '}
                <strong className="font-mono tracking-wider">
                  {devResetCode}
                </strong>
              </AlertDescription>
            </Alert>
          )}

          {step === 'request' ? (
            <>
              <form onSubmit={handleRequestCode} className="mt-6 space-y-4">
                <div>
                  <Label
                    htmlFor="reset-request-email"
                    className="mb-1.5 text-xs font-bold text-[#1B112B]"
                  >
                    UiTM Student Email
                  </Label>
                  <Input
                    id="reset-request-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="2024000005@student.uitm.edu.my"
                    className="h-10 bg-[#F8F6FC] px-3 text-[#1B112B]"
                  />
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={isSubmitting || !email.trim()}
                  className="h-11 w-full rounded-full text-sm font-bold"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isSubmitting
                    ? 'Sending Code...'
                    : 'Send 6-Digit Reset Code'}
                </Button>
              </form>

              <div className="mt-4 flex items-center justify-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setError(null)
                    setInfoMessage(null)
                    setDevResetCode(null)
                    setEditingEmail(!email.trim())
                    setStep('confirm')
                  }}
                  className="text-xs font-bold text-[#330066] hover:bg-[#F2EFF7] hover:text-[#24004A]"
                >
                  Already have a 6-digit code?
                </Button>
              </div>
            </>
          ) : (
            <>
              <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
                {editingEmail ? (
                  <div>
                    <Label
                      htmlFor="reset-email-input"
                      className="mb-1.5 text-xs font-bold text-[#1B112B]"
                    >
                      UiTM Student Email
                    </Label>
                    <Input
                      id="reset-email-input"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="2024000005@student.uitm.edu.my"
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
                    htmlFor="reset-code"
                    className="mb-1.5 text-xs font-bold text-[#1B112B]"
                  >
                    6-Digit Reset Code
                  </Label>
                  <Input
                    id="reset-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    value={code}
                    onChange={(e) =>
                      setCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="000000"
                    className="h-11 bg-[#F8F6FC] px-3 text-center font-mono text-lg font-bold tracking-[0.35em] text-[#1B112B]"
                  />
                </div>

                <div>
                  <Label
                    htmlFor="reset-new-password"
                    className="mb-1.5 text-xs font-bold text-[#1B112B]"
                  >
                    New Password
                  </Label>
                  <Input
                    id="reset-new-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="h-10 bg-[#F8F6FC] px-3 text-[#1B112B]"
                  />
                </div>

                <div>
                  <Label
                    htmlFor="reset-confirm-password"
                    className="mb-1.5 text-xs font-bold text-[#1B112B]"
                  >
                    Confirm New Password
                  </Label>
                  <Input
                    id="reset-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    aria-invalid={passwordsMismatch}
                    className="h-10 bg-[#F8F6FC] px-3 text-[#1B112B]"
                  />
                  {passwordsMismatch && (
                    <p
                      role="alert"
                      className="mt-1 text-xs font-medium text-rose-700"
                    >
                      Passwords do not match.
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={
                    isSubmitting ||
                    !email.trim() ||
                    code.length !== 6 ||
                    newPassword.length < 8 ||
                    newPassword !== confirmPassword
                  }
                  className="h-11 w-full rounded-full text-sm font-bold"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isSubmitting ? 'Updating Password...' : 'Update Password'}
                </Button>
              </form>

              <div className="mt-4 flex items-center justify-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isResending || cooldownSeconds > 0}
                  onClick={() => void handleResendCode()}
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
            </>
          )}

          <p className="mt-5 text-center text-xs text-[#4B3D60]">
            <Link to="/login" className="font-bold text-[#330066] underline">
              Back to sign in
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  )
}
