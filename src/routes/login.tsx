import { useForm } from '@tanstack/react-form'
import { useQueryClient } from '@tanstack/react-query'
import {
  createFileRoute,
  Link,
  redirect,
  useNavigate,
  useRouter,
} from '@tanstack/react-router'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { z } from 'zod'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Footer } from '../components/Footer'
import { GoogleSignInButton } from '../components/GoogleSignInButton'
import { Navbar } from '../components/Navbar'
import { type AuthUser, getAuthConfig, loginStudent } from '../server/auth'

const loginSearchSchema = z.object({
  reset: z.enum(['success']).optional().catch(undefined),
})

export const Route = createFileRoute('/login')({
  validateSearch: (search) => loginSearchSchema.parse(search),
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
  loader: () => getAuthConfig(),
  component: LoginPage,
})

function LoginPage() {
  const { currentUser } = Route.useRouteContext()
  const { googleClientId } = Route.useLoaderData()
  const search = Route.useSearch()
  const router = useRouter()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState<string | null>(null)

  async function routeAuthenticatedUser(user: AuthUser, needsCampus: boolean) {
    queryClient.clear()
    await router.invalidate()
    if (user.role === 'banned') {
      await navigate({ to: '/banned' })
    } else if (needsCampus || user.campus.trim() === '') {
      await navigate({ to: '/complete-registration' })
    } else if (user.role === 'admin') {
      await navigate({ to: '/admin', search: { tab: undefined } })
    } else {
      await navigate({
        to: '/marketplace',
        search: { search: '', campus: undefined, tag: '', page: 1 },
      })
    }
  }

  const form = useForm({
    defaultValues: {
      email: '',
      password: '',
    },
    onSubmit: async ({ value }) => {
      setServerError(null)
      const res = await loginStudent({ data: value })
      if (!res.ok) {
        if ('needsVerification' in res && res.needsVerification) {
          await navigate({
            to: '/verify-email',
            search: { email: res.email },
          })
          return
        }
        setServerError(res.error)
        return
      }
      await routeAuthenticatedUser(res.user, res.user.campus.trim() === '')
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

          {search.reset === 'success' && !serverError && (
            <Alert
              aria-live="polite"
              className="mt-4 border-[#0F7B5F]/30 bg-[#F1F8F5] text-[#0B5E48]"
            >
              <CheckCircle2 className="h-4 w-4 text-[#0B5E48]" />
              <AlertDescription className="text-xs font-medium text-[#0B5E48]">
                Your password has been updated. Sign in with your new password.
              </AlertDescription>
            </Alert>
          )}

          {serverError && (
            <Alert
              variant="destructive"
              aria-live="polite"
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
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <Label
                      htmlFor="login-password"
                      className="text-xs font-bold text-[#1B112B]"
                    >
                      Password
                    </Label>
                    <Link
                      to="/forgot-password"
                      className="text-xs font-semibold text-[#330066] hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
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

          {googleClientId && (
            <div className="mt-5 space-y-4">
              <div className="flex items-center gap-3">
                <Separator className="flex-1 bg-[#E2DAEE]" />
                <span className="text-xs font-medium text-[#65577B]">or</span>
                <Separator className="flex-1 bg-[#E2DAEE]" />
              </div>
              <GoogleSignInButton
                clientId={googleClientId}
                text="continue_with"
                onSuccess={async ({ user, needsCampus }) => {
                  setServerError(null)
                  await routeAuthenticatedUser(user, needsCampus)
                }}
                onError={(message) => setServerError(message)}
              />
            </div>
          )}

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
