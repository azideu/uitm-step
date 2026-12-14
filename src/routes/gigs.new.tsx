import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Footer } from '../components/Footer'
import { GigFormStudio } from '../components/GigFormStudio'
import { Navbar } from '../components/Navbar'
import { listTags } from '../server/marketplace'

export const Route = createFileRoute('/gigs/new')({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData({
      queryKey: ['tags'],
      queryFn: () => listTags(),
    })
  },
  component: NewGigPage,
})

function NewGigPage() {
  const { currentUser } = Route.useRouteContext()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: tags } = useSuspenseQuery({
    queryKey: ['tags'],
    queryFn: () => listTags(),
  })

  if (!currentUser) {
    return (
      <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16">
          <Card className="border border-[#DCD3EC] p-4 ring-0">
            <CardContent className="p-4">
              <h1 className="font-display text-2xl font-bold text-[#330066]">
                Sign in to post a student gig
              </h1>
              <p className="mt-2 text-sm text-[#4B3D60]">
                Only verified <span className="font-mono">@student.uitm.edu.my</span>{' '}
                accounts can list services on UiTM STEP.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild className="rounded-full px-5 font-bold">
                  <Link to="/login">Sign In</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="rounded-full border-[#330066] px-5 font-bold text-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
                >
                  <Link to="/register">Register Student ID</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    )
  }

  if (currentUser.role !== 'student') {
    return (
      <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16">
          <Card className="border border-[#DCD3EC] p-4 ring-0">
            <CardContent className="p-4">
              <h1 className="font-display text-2xl font-bold text-[#330066]">
                Account restricted
              </h1>
              <p className="mt-2 text-sm text-[#4B3D60]">
                Your account role ({currentUser.role}) cannot publish new student
                listings.
              </p>
              <div className="mt-5">
                <Button asChild className="rounded-full px-5 font-bold">
                  <Link to="/">Return Home</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />
      <main className="mx-auto w-full max-w-[1260px] flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <div className="mb-5">
          <Link
            to="/dashboard"
            search={{ mode: 'selling', search: undefined, status: undefined }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B3D60] hover:text-[#330066]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Selling Workspace
          </Link>
        </div>

        <GigFormStudio
          mode="create"
          currentUser={currentUser}
          tags={tags}
          onSubmitSuccess={async () => {
            await Promise.all([
              queryClient.invalidateQueries({ queryKey: ['dashboard-data'] }),
              queryClient.invalidateQueries({ queryKey: ['gigs'] }),
              queryClient.invalidateQueries({ queryKey: ['featured-gigs'] }),
              queryClient.invalidateQueries({ queryKey: ['tags'] }),
            ])
            await navigate({
              to: '/dashboard',
              search: { mode: 'selling', search: undefined, status: undefined },
            })
          }}
        />
      </main>
      <Footer />
    </div>
  )
}
