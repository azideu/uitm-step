import { useForm } from '@tanstack/react-form'
import { createFileRoute, Link, useNavigate, useRouter } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
      if (res.user.role === 'banned') {
        await navigate({ to: '/banned' })
      } else if (res.user.role === 'admin') {
        await navigate({ to: '/admin', search: { tab: undefined } })
      } else {
        await navigate({
          to: '/marketplace',
          search: { search: '', campus: undefined, tag: '', page: 1 },
        })
      }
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
            <Alert
              variant="destructive"
              className="mt-4 border-rose-300 bg-rose-50 text-rose-800"
            >
              <AlertDescription className="text-xs font-medium text-rose-800">
                {serverError}
              </AlertDescription>
            </Alert>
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
                  <Label
                    htmlFor="login-email"
                    className="mb-1.5 text-xs font-bold text-[#1B112B]"
                  >
                    UiTM Student Email
                  </Label>
                  <Input
                    id="login-email"
                    type="email"
                    required
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder="2024000005@student.uitm.edu.my"
                    className="h-10 bg-[#F8F6FC] px-3 text-[#1B112B]"
                  />
                </div>
              )}
            </form.Field>

            <form.Field name="password">
              {(field) => (
                <div>
                  <Label
                    htmlFor="login-password"
                    className="mb-1.5 text-xs font-bold text-[#1B112B]"
                  >
                    Password
                  </Label>
                  <Input
                    id="login-password"
                    type="password"
                    required
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    className="h-10 bg-[#F8F6FC] px-3 text-[#1B112B]"
                  />
                </div>
              )}
            </form.Field>

            <form.Subscribe selector={(state) => state.isSubmitting}>
              {(isSubmitting) => (
                <Button
                  type="submit"
                  size="lg"
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-full text-sm font-bold"
                >
                  {isSubmitting && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  {isSubmitting ? 'Signing In...' : 'Sign In'}
                </Button>
              )}
            </form.Subscribe>
          </form>

          <Alert className="mt-5 border-[#DCD3EC] bg-[#F2EFF7]">
            <AlertDescription className="space-y-1 text-xs text-[#4B3D60]">
              <div>
                Seed student:{' '}
                <span className="font-mono font-semibold text-[#330066]">
                  2024000005@student.uitm.edu.my
                </span>{' '}
                / password{' '}
                <span className="font-mono font-semibold text-[#330066]">
                  password
                </span>
              </div>
              <div>
                Seed admin:{' '}
                <span className="font-mono font-semibold text-[#330066]">
                  2024000001@student.uitm.edu.my
                </span>{' '}
                / password{' '}
                <span className="font-mono font-semibold text-[#330066]">
                  password
                </span>
              </div>
            </AlertDescription>
          </Alert>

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
