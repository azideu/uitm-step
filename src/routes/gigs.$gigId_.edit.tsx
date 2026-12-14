import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Eye, PauseCircle, PlayCircle, X } from 'lucide-react'
import { useState } from 'react'
import { Alert, AlertAction, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Footer } from '../components/Footer'
import { GigFormStudio } from '../components/GigFormStudio'
import { Navbar } from '../components/Navbar'
import { getGigForEdit, toggleGigStatus } from '../server/gigs'
import { listTags } from '../server/marketplace'

export const Route = createFileRoute('/gigs/$gigId_/edit')({
  loader: async ({ context, params }) => {
    const gigId = Number(params.gigId)
    await context.queryClient.ensureQueryData({
      queryKey: ['tags'],
      queryFn: () => listTags(),
    })
    if (Number.isInteger(gigId) && gigId > 0) {
      await context.queryClient.ensureQueryData({
        queryKey: ['gig-edit', gigId],
        queryFn: () => getGigForEdit({ data: { gigId } }),
      })
    }
  },
  component: EditGigPage,
})

function EditGigPage() {
  const { gigId } = Route.useParams()
  const numericId = Number(gigId)
  const { currentUser } = Route.useRouteContext()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: tags } = useSuspenseQuery({
    queryKey: ['tags'],
    queryFn: () => listTags(),
  })

  const { data: editData } = useSuspenseQuery({
    queryKey: ['gig-edit', numericId],
    queryFn: () =>
      Number.isInteger(numericId) && numericId > 0
        ? getGigForEdit({ data: { gigId: numericId } })
        : Promise.resolve({
            status: 'forbidden' as const,
            error: 'Invalid gig ID.',
          }),
  })

  const [statusMessage, setStatusMessage] = useState<{
    tone: 'success' | 'error'
    text: string
  } | null>(null)

  const toggleMutation = useMutation({
    mutationFn: (nextStatus: 'active' | 'inactive') =>
      toggleGigStatus({ data: { gigId: numericId, status: nextStatus } }),
    onSuccess: (res) => {
      if (!res.ok) {
        setStatusMessage({ tone: 'error', text: res.error })
        return
      }
      setStatusMessage({
        tone: 'success',
        text:
          res.status === 'active'
            ? 'Listing is now Active in the marketplace.'
            : 'Listing is now Paused (hidden from new hires).',
      })
      void queryClient.invalidateQueries({ queryKey: ['gig-edit', numericId] })
      void queryClient.invalidateQueries({ queryKey: ['gig', numericId] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard-data'] })
      void queryClient.invalidateQueries({ queryKey: ['gigs'] })
    },
  })

  if (editData.status === 'unauthenticated' || !currentUser) {
    return (
      <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16">
          <Card className="border border-[#DCD3EC] p-4 ring-0">
            <CardContent className="p-4">
              <h1 className="font-display text-2xl font-bold text-[#330066]">
                Sign in to edit listing
              </h1>
              <p className="mt-2 text-sm text-[#4B3D60]">
                Only the verified UiTM student seller who created this gig can
                edit it.
              </p>
              <div className="mt-6">
                <Button asChild className="rounded-full px-5 font-bold">
                  <Link to="/login">Sign In</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    )
  }

  if (editData.status === 'forbidden') {
    return (
      <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16">
          <Card className="border border-[#DCD3EC] p-4 ring-0">
            <CardContent className="p-4">
              <h1 className="font-display text-2xl font-bold text-[#330066]">
                Listing cannot be edited
              </h1>
              <p className="mt-2 text-sm text-[#4B3D60]">{editData.error}</p>
              <div className="mt-5">
                <Button asChild className="rounded-full px-5 font-bold">
                  <Link
                    to="/dashboard"
                    search={{ mode: 'selling', search: undefined, status: undefined }}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Selling Workspace
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    )
  }

  const { gig } = editData
  const isActive = gig.status === 'active'

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />
      <main className="mx-auto w-full max-w-[1260px] flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/dashboard"
            search={{ mode: 'selling', search: undefined, status: undefined }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B3D60] hover:text-[#330066]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Selling Workspace
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={`font-mono text-xs font-bold uppercase ${
                isActive
                  ? 'border-[#0F7B5F]/35 bg-[#F1F8F5] text-[#0B5E48]'
                  : 'border-[#B89200]/40 bg-[#FFFBE8] text-[#8A6D00]'
              }`}
            >
              {isActive ? 'Active' : 'Paused'}
            </Badge>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={toggleMutation.isPending}
              onClick={() =>
                toggleMutation.mutate(isActive ? 'inactive' : 'active')
              }
              className="rounded-full bg-white px-3.5 text-xs font-semibold text-[#1B112B] hover:border-[#330066] hover:bg-[#F2EFF7]"
            >
              {isActive ? (
                <PauseCircle className="h-3.5 w-3.5 text-[#8A6D00]" />
              ) : (
                <PlayCircle className="h-3.5 w-3.5 text-[#0B5E48]" />
              )}
              {isActive ? 'Pause Listing' : 'Activate Listing'}
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="rounded-full bg-white px-3.5 text-xs font-semibold text-[#330066] hover:border-[#330066] hover:bg-[#F2EFF7]"
            >
              <Link to="/gigs/$gigId" params={{ gigId: String(gig.gigId) }}>
                <Eye className="h-3.5 w-3.5" />
                View Live
              </Link>
            </Button>
          </div>
        </div>

        {statusMessage && (
          <Alert
            role="status"
            className={`mb-5 rounded-xl px-4 py-3 ${
              statusMessage.tone === 'success'
                ? 'border-[#0F7B5F]/35 bg-[#F1F8F5] text-[#0B5E48]'
                : 'border-rose-300 bg-rose-50 text-rose-800'
            }`}
          >
            <AlertDescription
              className={`text-xs font-semibold ${
                statusMessage.tone === 'success'
                  ? 'text-[#0B5E48]'
                  : 'text-rose-800'
              }`}
            >
              {statusMessage.text}
            </AlertDescription>
            <AlertAction>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Dismiss message"
                onClick={() => setStatusMessage(null)}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </AlertAction>
          </Alert>
        )}

        <GigFormStudio
          mode="edit"
          currentUser={currentUser}
          tags={tags}
          initialValues={{
            gigId: gig.gigId,
            title: gig.title,
            category: gig.category,
            price: gig.price.toFixed(2),
            description: gig.description,
            imageUrl: gig.imageUrl,
            youtubeUrl: gig.youtubeUrl,
            tagIds: gig.tagIds,
          }}
          onSubmitSuccess={async (updatedId) => {
            await Promise.all([
              queryClient.invalidateQueries({ queryKey: ['dashboard-data'] }),
              queryClient.invalidateQueries({ queryKey: ['gigs'] }),
              queryClient.invalidateQueries({ queryKey: ['gig', updatedId] }),
              queryClient.invalidateQueries({ queryKey: ['gig-edit', updatedId] }),
              queryClient.invalidateQueries({ queryKey: ['featured-gigs'] }),
              queryClient.invalidateQueries({ queryKey: ['tags'] }),
            ])
            await navigate({
              to: '/gigs/$gigId',
              params: { gigId: String(updatedId) },
            })
          }}
        />
      </main>
      <Footer />
    </div>
  )
}
