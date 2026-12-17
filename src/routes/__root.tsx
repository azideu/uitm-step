import { QueryClient } from '@tanstack/react-query'
import {
  createRootRouteWithContext,
  HeadContent,
  Link,
  Outlet,
  redirect,
  Scripts,
} from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { CANONICAL_APP_NAME } from '../lib/uitm'
import { getCurrentUser } from '../server/auth'
import appCss from '../styles/app.css?url'

export interface RouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<RouterContext>()({
  beforeLoad: async ({ location }) => {
    const currentUser = await getCurrentUser()
    if (
      currentUser?.role === 'banned' &&
      location.pathname !== '/banned' &&
      !location.pathname.startsWith('/uploads/')
    ) {
      throw redirect({ to: '/banned' })
    }
    if (
      currentUser &&
      currentUser.role !== 'banned' &&
      currentUser.campus.trim() === '' &&
      location.pathname !== '/complete-registration' &&
      !location.pathname.startsWith('/uploads/')
    ) {
      throw redirect({ to: '/complete-registration' })
    }
    return { currentUser }
  },
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: CANONICAL_APP_NAME },
      { name: 'theme-color', content: '#330066' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', type: 'image/svg+xml', href: '/images/STEP.svg' },
    ],
  }),
  notFoundComponent: () => (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <Card className="border border-[#DCD3EC] p-4 ring-0">
        <CardContent className="p-4">
          <h1 className="font-display text-2xl font-bold text-[#330066]">
            Notice not found on this board
          </h1>
          <p className="mt-2 text-sm text-[#4B3D60]">
            The campus listing or route you opened does not exist.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild className="rounded-full px-5">
              <Link to="/">Back to Pinboard</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-full border-[#330066] px-5 text-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
            >
              <Link
                to="/marketplace"
                search={{ search: '', campus: undefined, tag: '', page: 1 }}
              >
                Open Marketplace
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  ),
  component: RootDocument,
})

function RootDocument() {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body className="min-h-screen bg-[#F2EFF7] text-[#1B112B]">
        <Outlet />
        <Scripts />
      </body>
    </html>
  )
}
