import { useForm } from '@tanstack/react-form'
import {
  createFileRoute,
  Link,
  redirect,
  useNavigate,
  useRouter,
} from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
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
import { Footer } from '../components/Footer'
import { GoogleSignInButton } from '../components/GoogleSignInButton'
import { Navbar } from '../components/Navbar'
import {
  CAMPUS_STATES,
  extractStudentId,
  UITM_CAMPUSES,
} from '../lib/uitm'
import { type AuthUser, getAuthConfig, registerStudent } from '../server/auth'

export const Route = createFileRoute('/register')({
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
  component: RegisterPage,
})

function RegisterPage() {
  const { currentUser } = Route.useRouteContext()
  const { googleClientId } = Route.useLoaderData()
  const router = useRouter()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)

  async function routeAuthenticatedUser(user: AuthUser, needsCampus: boolean) {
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
      await navigate({
        to: '/verify-email',
        search: { email: res.email },
      })
    },
  })

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-12">
        <div className="flyer-paper p-8">
          <span aria-hidden="true" className="tape-pin-left" />
          <span aria-hidden="true" className="tape-pin-right" />
          <h1 className="font-display text-2xl font-bold text-[#330066]">
            Register with Student ID
          </h1>
          <p className="mt-1 text-xs text-[#4B3D60]">
            Requires a 10-digit <span className="font-mono">@student.uitm.edu.my</span> email.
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
                      <Label
                        htmlFor="reg-email"
                        className="mb-1.5 text-xs font-bold text-[#1B112B]"
                      >
                        Student Email
                      </Label>
                      <Input
                        id="reg-email"
                        type="email"
                        required
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                        placeholder="2024123456@student.uitm.edu.my"
                        className="h-10 bg-[#F8F6FC] px-3 text-[#1B112B]"
                      />
                    </div>
                    <div>
                      <Label
                        htmlFor="reg-student-id"
                        className="mb-1 text-xs font-bold text-[#4B3D60]"
                      >
                        Extracted 10-Digit Student ID
                      </Label>
                      <Input
                        id="reg-student-id"
                        type="text"
                        readOnly
                        value={extracted ?? ''}
                        placeholder="Auto-extracted from email"
                        className="h-9 bg-[#F2EFF7] px-3 font-mono text-xs text-[#330066]"
                      />
                    </div>
                  </>
                )
              }}
            </form.Field>

            <form.Field name="name">
              {(field) => (
                <div>
                  <Label
                    htmlFor="reg-name"
                    className="mb-1.5 text-xs font-bold text-[#1B112B]"
                  >
                    Full Name
                  </Label>
                  <Input
                    id="reg-name"
                    type="text"
                    required
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    className="h-10 bg-[#F8F6FC] px-3 text-[#1B112B]"
                  />
                </div>
              )}
            </form.Field>

            <form.Field name="campus">
              {(field) => (
                <div>
                  <Label
                    htmlFor="reg-campus"
                    className="mb-1.5 text-xs font-bold text-[#1B112B]"
                  >
                    Home UiTM Campus
                  </Label>
                  <Select
                    value={field.state.value}
                    onValueChange={(val) => field.handleChange(val)}
                  >
                    <SelectTrigger
                      id="reg-campus"
                      className="h-10 w-full bg-[#F8F6FC] px-3 text-sm text-[#1B112B]"
                    >
                      <SelectValue placeholder="Select UiTM campus" />
                    </SelectTrigger>
                    <SelectContent>
                      {CAMPUS_STATES.map((state) => (
                        <SelectGroup key={state}>
                          <SelectLabel className="text-xs font-bold text-[#4B3D60]">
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
              )}
            </form.Field>

            <form.Field name="password">
              {(field) => (
                <div>
                  <Label
                    htmlFor="reg-password"
                    className="mb-1.5 text-xs font-bold text-[#1B112B]"
                  >
                    Password
                  </Label>
                  <Input
                    id="reg-password"
                    type="password"
                    minLength={6}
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
                  {isSubmitting
                    ? 'Creating Account...'
                    : 'Create Verified Account'}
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
                text="signup_with"
                onSuccess={async ({ user, needsCampus }) => {
                  setError(null)
                  await routeAuthenticatedUser(user, needsCampus)
                }}
                onError={(message) => setError(message)}
              />
            </div>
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
