import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Link,
  useLocation,
  useNavigate,
  useRouter,
} from '@tanstack/react-router'
import { Menu, Plus } from 'lucide-react'
import { useState } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import type { AuthUser } from '../server/auth'
import { logoutStudent } from '../server/auth'
import { getUnreadMessageCount } from '../server/chat'
import { shortCampusName } from '../lib/uitm'
import { NotificationBell } from './NotificationBell'

interface NavbarProps {
  currentUser: AuthUser | null
}

const NAV_LINK_CLASS =
  'whitespace-nowrap rounded-md px-2.5 py-2 transition-colors hover:bg-white/10 hover:text-[#FFD700] focus-visible:outline-[#FFD700] xl:px-3.5'

const NAV_ACTIVE_PROPS = {
  className:
    '!text-[#FFD700] font-semibold underline decoration-[#FFD700] decoration-2 underline-offset-[6px]',
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return (parts[0]?.slice(0, 2) || 'US').toUpperCase()
}

function isProtectedRoute(pathname: string): boolean {
  return (
    pathname === '/admin' ||
    pathname === '/dashboard' ||
    pathname === '/chat' ||
    pathname === '/profile' ||
    pathname === '/complete-registration' ||
    pathname === '/gigs/new' ||
    pathname.startsWith('/checkout/') ||
    /^\/gigs\/[^/]+\/edit$/.test(pathname)
  )
}

export function Navbar({ currentUser }: NavbarProps) {
  const router = useRouter()
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const [mobileOpen, setMobileOpen] = useState(false)

  const { data: unreadData } = useQuery({
    queryKey: ['chat-unread-count'],
    queryFn: () => getUnreadMessageCount(),
    enabled: Boolean(currentUser && currentUser.role === 'student'),
    refetchInterval: 5000,
    refetchIntervalInBackground: false,
  })
  const unreadCount = unreadData?.count ?? 0

  async function handleLogout() {
    await logoutStudent()
    setMobileOpen(false)
    queryClient.clear()
    await router.invalidate()
    if (isProtectedRoute(location.pathname)) {
      await navigate({ to: '/login', replace: true })
    }
  }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 h-16 border-b border-[#4F1A85]/60 bg-[#330066] text-white shadow-[0_6px_20px_-8px_rgba(20,17,29,0.35)]">
        <div className="mx-auto flex h-full max-w-[1344px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-[#FFD700]"
        >
          <img
            src="/images/STEP.svg"
            alt="UiTM STEP mark"
            className="h-10 w-10 shrink-0 object-contain"
          />
          <span className="font-brand text-xl font-bold tracking-tight text-white sm:text-[21px]">
            UiTM STEP
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-0.5 text-sm font-medium text-white/90 lg:flex xl:gap-1"
        >
          <Link
            to="/marketplace"
            search={{ search: '', campus: undefined, tag: '', page: 1 }}
            activeOptions={{ includeSearch: false }}
            className={NAV_LINK_CLASS}
            activeProps={NAV_ACTIVE_PROPS}
          >
            Marketplace
          </Link>
          <Link
            to="/how-it-works"
            className={NAV_LINK_CLASS}
            activeProps={NAV_ACTIVE_PROPS}
          >
            How It Works
          </Link>
          <Link
            to="/guides"
            className={NAV_LINK_CLASS}
            activeProps={NAV_ACTIVE_PROPS}
          >
            Guides
          </Link>
          {currentUser?.role === 'student' && (
            <Link
              to="/dashboard"
              search={{ mode: undefined, search: undefined, status: undefined }}
              activeOptions={{ includeSearch: false }}
              className={NAV_LINK_CLASS}
              activeProps={NAV_ACTIVE_PROPS}
            >
              Dashboard
            </Link>
          )}
          {currentUser?.role === 'admin' && (
            <Link
              to="/admin"
              search={{ tab: undefined }}
              activeOptions={{ includeSearch: false }}
              className={NAV_LINK_CLASS}
              activeProps={NAV_ACTIVE_PROPS}
            >
              Admin
            </Link>
          )}
          {currentUser?.role === 'student' && (
            <Link
              to="/chat"
              search={{ user: undefined }}
              activeOptions={{ includeSearch: false }}
              className={`inline-flex items-center gap-1.5 ${NAV_LINK_CLASS}`}
              activeProps={NAV_ACTIVE_PROPS}
            >
              <span>Chat</span>
              {unreadCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FFD700] px-1.5 font-mono text-xs font-bold text-[#330066] tabular-nums">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {currentUser && currentUser.role !== 'banned' && (
            <NotificationBell currentUser={currentUser} />
          )}
          {currentUser ? (
            <div className="hidden items-center gap-2 lg:flex">
              {currentUser.role === 'student' && (
                <Button
                  asChild
                  variant="secondary"
                  size="sm"
                  className="shrink-0 whitespace-nowrap rounded-full px-3.5 text-xs font-bold"
                >
                  <Link to="/gigs/new">
                    <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                    Post a Gig
                  </Link>
                </Button>
              )}
              {currentUser.role === 'admin' ? (
                <Link
                  to="/admin"
                  search={{ tab: undefined }}
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-white/25 bg-white/10 py-1 pr-3 pl-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline-[#FFD700]"
                >
                  <Avatar size="sm" className="after:border-transparent">
                    {currentUser.profilePicture && (
                      <AvatarImage src={currentUser.profilePicture} alt="" />
                    )}
                    <AvatarFallback className="bg-[#FFD700] text-[10px] font-extrabold text-[#330066]">
                      {getInitials(currentUser.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span>{currentUser.name}</span>
                  <span className="hidden border-l border-white/25 pl-2 font-mono text-xs text-[#FFE875] xl:inline">
                    Admin
                  </span>
                </Link>
              ) : (
                <Link
                  to="/profile"
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-white/25 bg-white/10 py-1 pr-3 pl-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline-[#FFD700]"
                >
                  <Avatar size="sm" className="after:border-transparent">
                    {currentUser.profilePicture && (
                      <AvatarImage src={currentUser.profilePicture} alt="" />
                    )}
                    <AvatarFallback className="bg-[#FFD700] text-[10px] font-extrabold text-[#330066]">
                      {getInitials(currentUser.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span>{currentUser.name}</span>
                  <span className="hidden border-l border-white/25 pl-2 font-mono text-xs text-[#FFE875] xl:inline">
                    {shortCampusName(currentUser.campus)}
                  </span>
                </Link>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="shrink-0 whitespace-nowrap rounded-full border-white/35 bg-transparent px-4 text-xs font-semibold text-white hover:border-white hover:bg-white/15 hover:text-white focus-visible:outline-[#FFD700]"
              >
                Sign out
              </Button>
            </div>
          ) : (
            <>
              <div className="hidden items-center gap-2 lg:flex">
                <Button
                  asChild
                  variant="ghost"
                  size="default"
                  className="whitespace-nowrap text-sm font-semibold text-white/90 hover:bg-white/10 hover:text-[#FFD700]"
                >
                  <Link to="/login">Login</Link>
                </Button>
                <Button
                  asChild
                  variant="secondary"
                  size="default"
                  className="whitespace-nowrap rounded-full px-5 text-sm font-bold"
                >
                  <Link to="/register">Register</Link>
                </Button>
              </div>
              <Button
                asChild
                variant="secondary"
                size="sm"
                className="rounded-full px-3.5 text-xs font-bold lg:hidden"
              >
                <Link to="/register">Register</Link>
              </Button>
            </>
          )}

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={
                  mobileOpen ? 'Close navigation menu' : 'Open navigation menu'
                }
                aria-expanded={mobileOpen}
                className="h-10 w-10 rounded-lg border border-white/25 bg-white/10 text-white hover:bg-white/15 hover:text-white focus-visible:outline-[#FFD700] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-[290px] border-[#4F1A85] bg-[#330066] p-4 text-white"
            >
              <SheetHeader className="p-0 pb-3 text-left">
                <SheetTitle className="flex items-center gap-2 text-white">
                  <img
                    src="/images/STEP.svg"
                    alt="UiTM STEP"
                    className="h-8 w-8 object-contain"
                  />
                  <span className="font-brand text-base font-bold text-white">
                    UiTM STEP
                  </span>
                </SheetTitle>
              </SheetHeader>

              <Separator className="bg-white/15" />

              <div className="flex flex-col gap-1 py-2 text-sm font-semibold text-white">
                <Link
                  to="/marketplace"
                  search={{ search: '', campus: undefined, tag: '', page: 1 }}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md px-3 py-2 transition-colors hover:bg-white/10 hover:text-[#FFD700] focus-visible:outline-[#FFD700]"
                >
                  Marketplace
                </Link>
                <Link
                  to="/how-it-works"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md px-3 py-2 transition-colors hover:bg-white/10 hover:text-[#FFD700] focus-visible:outline-[#FFD700]"
                >
                  How It Works
                </Link>
                <Link
                  to="/guides"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md px-3 py-2 transition-colors hover:bg-white/10 hover:text-[#FFD700] focus-visible:outline-[#FFD700]"
                >
                  Guides
                </Link>
                {currentUser?.role === 'student' && (
                  <Link
                    to="/dashboard"
                    search={{
                      mode: undefined,
                      search: undefined,
                      status: undefined,
                    }}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-md px-3 py-2 text-[#FFD700] transition-colors hover:bg-white/10 focus-visible:outline-[#FFD700]"
                  >
                    Dashboard ({shortCampusName(currentUser.campus)})
                  </Link>
                )}
                {currentUser?.role === 'admin' && (
                  <Link
                    to="/admin"
                    search={{ tab: undefined }}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-md px-3 py-2 text-[#FFD700] transition-colors hover:bg-white/10 focus-visible:outline-[#FFD700]"
                  >
                    Admin Console
                  </Link>
                )}
                {currentUser?.role === 'student' && (
                  <>
                    <Link
                      to="/chat"
                      search={{ user: undefined }}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between rounded-md px-3 py-2 transition-colors hover:bg-white/10 hover:text-[#FFD700] focus-visible:outline-[#FFD700]"
                    >
                      <span>Chat</span>
                      {unreadCount > 0 && (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FFD700] px-1.5 font-mono text-xs font-bold text-[#330066] tabular-nums">
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                      )}
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-md px-3 py-2 transition-colors hover:bg-white/10 hover:text-[#FFD700] focus-visible:outline-[#FFD700]"
                    >
                      Profile Settings
                    </Link>
                  </>
                )}
              </div>

              <Separator className="bg-white/15" />

              <div className="mt-2 flex flex-col gap-2.5">
                {currentUser ? (
                  <>
                    {currentUser.role === 'student' && (
                      <Button
                        asChild
                        variant="secondary"
                        className="w-full rounded-full font-bold"
                      >
                        <Link
                          to="/gigs/new"
                          onClick={() => setMobileOpen(false)}
                        >
                          <Plus aria-hidden="true" className="h-4 w-4" />
                          Post a Gig
                        </Link>
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleLogout}
                      className="w-full rounded-full border-white/35 bg-transparent text-xs font-semibold text-white hover:border-white hover:bg-white/15 hover:text-white"
                    >
                      Sign out
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      asChild
                      variant="outline"
                      className="w-full rounded-full border-white/35 bg-transparent font-semibold text-white hover:border-white hover:bg-white/10 hover:text-white"
                    >
                      <Link to="/login" onClick={() => setMobileOpen(false)}>
                        Login
                      </Link>
                    </Button>
                    <Button
                      asChild
                      variant="secondary"
                      className="w-full rounded-full font-bold"
                    >
                      <Link to="/register" onClick={() => setMobileOpen(false)}>
                        Register
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
    <div aria-hidden="true" className="h-16 shrink-0" />
    </>
  )
}
