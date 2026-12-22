import { useQueryClient } from '@tanstack/react-query'
import {
  createFileRoute,
  redirect,
  useNavigate,
  useRouter,
} from '@tanstack/react-router'
import { Loader2, LogOut, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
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
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import { CAMPUS_STATES, UITM_CAMPUSES } from '../lib/uitm'
import { completeCampusSelection, logoutStudent } from '../server/auth'

export const Route = createFileRoute('/complete-registration')({
  beforeLoad: ({ context }) => {
    const user = context.currentUser
    if (!user) {
      throw redirect({ to: '/login' })
    }
    if (user.role === 'banned') {
      throw redirect({ to: '/banned' })
    }
    if (user.campus.trim() !== '') {
      if (user.role === 'admin') {
        throw redirect({ to: '/admin', search: { tab: undefined } })
      }
      throw redirect({
        to: '/marketplace',
        search: { search: '', campus: undefined, tag: '', page: 1 },
      })
    }
  },
  component: CompleteRegistrationPage,
})

function CompleteRegistrationPage() {
  const { currentUser } = Route.useRouteContext()
  const router = useRouter()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [campus, setCampus] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isSwitching, setIsSwitching] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!campus.trim()) {
      setError('Please select your home UiTM campus before continuing.')
      return
    }

    setError(null)
    setIsSaving(true)
    try {
      const res = await completeCampusSelection({ data: { campus } })
      if (!res.ok) {
        setError(res.error)
        return
      }
      await router.invalidate()
      if (currentUser?.role === 'admin') {
        await navigate({ to: '/admin', search: { tab: undefined } })
      } else {
        await navigate({
          to: '/marketplace',
          search: { search: '', campus: undefined, tag: '', page: 1 },
        })
      }
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSwitchAccount() {
    setIsSwitching(true)
    try {
      await logoutStudent()
      queryClient.clear()
      await router.invalidate()
      await navigate({ to: '/login' })
    } finally {
      setIsSwitching(false)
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
            Select Your Home Campus
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[#4B3D60]">
            Choose your UiTM branch so the marketplace can prioritize nearby
            student flyers alongside all 34 campuses.
          </p>

          {currentUser && (
            <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-[#DCD3EC] bg-[#F8F6FC] px-3.5 py-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5E48]" />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#1B112B]">
                  {currentUser.name}
                </p>
                <p className="truncate font-mono text-xs text-[#4B3D60]">
                  {currentUser.email}
                </p>
              </div>
            </div>
          )}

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

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <Label
                htmlFor="complete-campus"
                className="mb-1.5 text-xs font-bold text-[#1B112B]"
              >
                Home UiTM Campus
              </Label>
              <Select
                value={campus}
                onValueChange={(val) => {
                  setCampus(val)
                  setError(null)
                }}
              >
                <SelectTrigger
                  id="complete-campus"
                  className="h-10 w-full bg-[#F8F6FC] px-3 text-sm text-[#1B112B]"
                >
                  <SelectValue placeholder="Choose your UiTM campus" />
                </SelectTrigger>
                <SelectContent>
                  {CAMPUS_STATES.map((state) => (
                    <SelectGroup key={state}>
                      <SelectLabel className="text-xs font-bold text-[#4B3D60]">
                        {state}
                      </SelectLabel>
                      {UITM_CAMPUSES.filter((c) => c.state === state).map((c) => (
                        <SelectItem key={c.code} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={isSaving || isSwitching}
              className="h-11 w-full rounded-full text-sm font-bold"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSaving ? 'Saving Campus...' : 'Save Campus & Enter Marketplace'}
            </Button>
          </form>

          <div className="mt-5 flex justify-center">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isSaving || isSwitching}
              onClick={() => void handleSwitchAccount()}
              className="text-xs font-semibold text-[#4B3D60] hover:bg-[#F2EFF7] hover:text-[#330066]"
            >
              {isSwitching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LogOut className="h-3.5 w-3.5" />
              )}
              Wrong account? Sign out and switch
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
