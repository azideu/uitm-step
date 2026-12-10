import { useForm } from '@tanstack/react-form'
import { createFileRoute, Link, useNavigate, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import { extractStudentId, UITM_CAMPUSES } from '../lib/uitm'
import { registerStudent, verifyStudentOtp } from '../server/auth'

export const Route = createFileRoute('/register')({
  component: RegisterPage,
})

function RegisterPage() {
  const { currentUser } = Route.useRouteContext()
  const router = useRouter()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [pendingOtp, setPendingOtp] = useState<{
    email: string
    devOtp: string
  } | null>(null)
  const [otpInput, setOtpInput] = useState('')

  const form = useForm({
    defaultValues: {
      email: '',
      name: '',
      password: '',
      campus: UITM_CAMPUSES[0].value,
    },
    onSubmit: async ({ value }) => {
      setError(null)
      const res = await registerStudent({ data: value })
      if (!res.ok) {
        setError(res.error)
        return
      }
      setPendingOtp({ email: res.email, devOtp: res.devOtp })
    },
  })

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault()
    if (!pendingOtp) return
    setError(null)
    const res = await verifyStudentOtp({
      data: { email: pendingOtp.email, otp: otpInput },
    })
    if (!res.ok) {
      setError(res.error)
      return
    }
    await router.invalidate()
    await navigate({ to: '/marketplace', search: { search: '', campus: undefined, tag: '', page: 1 } })
  }

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-12">
        <div className="flyer-paper p-8">
          <span aria-hidden="true" className="tape-pin-left" />
          <span aria-hidden="true" className="tape-pin-right" />
          <h1 className="font-display text-2xl font-bold text-[#330066]">
            {pendingOtp ? 'Verify Student OTP' : 'Register with Student ID'}
          </h1>
          <p className="mt-1 text-xs text-[#4B3D60]">
            Requires a 10-digit <span className="font-mono">@student.uitm.edu.my</span> email.
          </p>

          {error && (
            <div className="mt-4 border border-rose-300 bg-rose-50 p-3 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          {pendingOtp ? (
            <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
              <div className="border border-[#DCD3EC] bg-[#F2EFF7] p-3 text-xs text-[#330066]">
                Dev OTP for <span className="font-mono">{pendingOtp.email}</span>:{' '}
                <strong className="font-mono">{pendingOtp.devOtp}</strong>
              </div>
              <div>
                <label
                  htmlFor="otp-code"
                  className="block text-xs font-bold text-[#1B112B]"
                >
                  6-Digit Verification Code
                </label>
                <input
                  id="otp-code"
                  type="text"
                  maxLength={6}
                  required
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  className="mt-1.5 w-full border border-[#DCD3EC] bg-[#F8F6FC] px-3 py-2.5 font-mono text-base tracking-widest text-[#1B112B]"
                />
              </div>
              <button
                type="submit"
                className="w-full cursor-pointer bg-[#330066] px-4 py-3 text-sm font-bold text-white"
              >
                Verify & Enter Marketplace
              </button>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void form.handleSubmit()
              }}
              className="mt-6 space-y-4"
            >
              <form.Field name="email">
                {(field) => {
                  const extracted = extractStudentId(field.state.value)
                  return (
                    <>
                      <div>
                        <label
                          htmlFor="reg-email"
                          className="block text-xs font-bold text-[#1B112B]"
                        >
                          Student Email
                        </label>
                        <input
                          id="reg-email"
                          type="email"
                          required
                          value={field.state.value}
                          onChange={(e) => field.handleChange(e.target.value)}
                          placeholder="2024123456@student.uitm.edu.my"
                          className="mt-1.5 w-full border border-[#DCD3EC] bg-[#F8F6FC] px-3 py-2.5 text-sm text-[#1B112B]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#4B3D60]">
                          Extracted 10-Digit Student ID
                        </label>
                        <input
                          type="text"
                          readOnly
                          value={extracted ?? ''}
                          placeholder="Auto-extracted from email"
                          className="mt-1 w-full border border-[#DCD3EC] bg-[#F2EFF7] px-3 py-2 font-mono text-xs text-[#330066]"
                        />
                      </div>
                    </>
                  )
                }}
              </form.Field>

              <form.Field name="name">
                {(field) => (
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block text-xs font-bold text-[#1B112B]"
                    >
                      Full Name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      className="mt-1.5 w-full border border-[#DCD3EC] bg-[#F8F6FC] px-3 py-2.5 text-sm text-[#1B112B]"
                    />
                  </div>
                )}
              </form.Field>

              <form.Field name="campus">
                {(field) => (
                  <div>
                    <label
                      htmlFor="reg-campus"
                      className="block text-xs font-bold text-[#1B112B]"
                    >
                      Home UiTM Campus
                    </label>
                    <select
                      id="reg-campus"
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      className="mt-1.5 w-full border border-[#DCD3EC] bg-[#F8F6FC] px-3 py-2.5 text-sm text-[#1B112B]"
                    >
                      {UITM_CAMPUSES.map((c) => (
                        <option key={c.code} value={c.value}>
                          {c.label} ({c.state})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </form.Field>

              <form.Field name="password">
                {(field) => (
                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block text-xs font-bold text-[#1B112B]"
                    >
                      Password
                    </label>
                    <input
                      id="reg-password"
                      type="password"
                      minLength={6}
                      required
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      className="mt-1.5 w-full border border-[#DCD3EC] bg-[#F8F6FC] px-3 py-2.5 text-sm text-[#1B112B]"
                    />
                  </div>
                )}
              </form.Field>

              <button
                type="submit"
                className="w-full cursor-pointer bg-[#330066] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#25004D]"
              >
                Create Verified Account
              </button>
            </form>
          )}

          <p className="mt-5 text-center text-xs text-[#4B3D60]">
            Already registered?{' '}
            <Link to="/login" className="font-bold text-[#330066] underline">
              Sign in
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  )
}
