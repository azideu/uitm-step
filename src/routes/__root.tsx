import { QueryClient } from '@tanstack/react-query'
import {
  createRootRouteWithContext,
  HeadContent,
  Link,
  Outlet,
  Scripts,
} from '@tanstack/react-router'
import { CANONICAL_FULL_NAME } from '../lib/uitm'
import { getCurrentUser } from '../server/auth'
import appCss from '../styles/app.css?url'

export interface RouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<RouterContext>()({
  beforeLoad: async () => {
    const currentUser = await getCurrentUser()
    return { currentUser }
  },
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: CANONICAL_FULL_NAME },
      { name: 'theme-color', content: '#330066' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', type: 'image/svg+xml', href: '/images/STEP.svg' },
    ],
  }),
  notFoundComponent: () => (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <div className="border border-[#DCD3EC] bg-white p-8">
        <h1 className="text-2xl font-bold text-[#330066]">
          Notice not found on this board
        </h1>
        <p className="mt-2 text-sm text-[#4B3D60]">
          The campus listing or route you opened does not exist.
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            to="/"
            className="bg-[#330066] px-4 py-2 text-sm font-semibold text-white"
          >
            Back to Pinboard
          </Link>
          <Link
            to="/marketplace"
            search={{ search: '', campus: undefined, tag: '', page: 1 }}
            className="border border-[#330066] px-4 py-2 text-sm font-semibold text-[#330066]"
          >
            Open Marketplace
          </Link>
        </div>
      </div>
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
