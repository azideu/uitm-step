import { useForm } from '@tanstack/react-form'
import { createFileRoute, Link, useNavigate, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import { loginStudent } from '../server/auth'

export const Route = createFileRoute('/login')({
  component: LoginPage,
})

function LoginPage() {
  const { currentUser } = Route.useRouteContext()
  const router = useRouter()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useForm({
    defaultValues: {
      email: '',
      password: '',
    },
    onSubmit: async ({ value }) => {
      setServerError(null)
      const res = await loginStudent({ data: value })
      if (!res.ok) {
        setServerError(res.error)
        return
      }
      await router.invalidate()
      await navigate({ to: '/marketplace', search: { search: '', campus: undefined, tag: '', page: 1 } })
    },
  })

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-14">
        <div className="flyer-paper p-8">
          <span aria-hidden="true" className="tape-pin-left" />
          <span aria-hidden="true" className="tape-pin-right" />
          <h1 className="font-display text-2xl font-bold text-[#330066]">
            Sign in to UiTM STEP
          </h1>
          <p className="mt-1 text-xs text-[#4B3D60]">
            Verified <span className="font-mono">@student.uitm.edu.my</span> student accounts only.
          </p>

          {serverError && (
            <div className="mt-4 border border-rose-300 bg-rose-50 p-3 text-xs font-medium text-rose-800">
              {serverError}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void form.handleSubmit()
            }}
            className="mt-6 space-y-4"
          >
            <form.Field name="email">
              {(field) => (
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-bold text-[#1B112B]"
                  >
                    UiTM Student Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder="2024000005@student.uitm.edu.my"
                    className="mt-1.5 w-full border border-[#DCD3EC] bg-[#F8F6FC] px-3 py-2.5 text-sm text-[#1B112B]"
                  />
                </div>
              )}
            </form.Field>

            <form.Field name="password">
              {(field) => (
                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-bold text-[#1B112B]"
                  >
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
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
              Sign In
            </button>
          </form>

          <div className="mt-5 border border-[#DCD3EC] bg-[#F2EFF7] p-3 text-xs text-[#4B3D60]">
            Seed test student: <span className="font-mono font-semibold text-[#330066]">2024000005@student.uitm.edu.my</span> / password <span className="font-mono font-semibold text-[#330066]">password</span>
          </div>

          <p className="mt-5 text-center text-xs text-[#4B3D60]">
            New UiTM student?{' '}
            <Link to="/register" className="font-bold text-[#330066] underline">
              Verify your 10-digit student email
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  )
}
