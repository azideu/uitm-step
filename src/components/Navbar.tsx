import { Link, useRouter } from '@tanstack/react-router'
import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import type { AuthUser } from '../server/auth'
import { logoutStudent } from '../server/auth'
import { shortCampusName } from '../lib/uitm'

interface NavbarProps {
  currentUser: AuthUser | null
}

const NAV_LINK_CLASS =
  'rounded-md px-3.5 py-2 transition-colors hover:bg-white/10 hover:text-[#FFD700] focus-visible:outline-[#FFD700]'

const NAV_ACTIVE_PROPS = {
  className:
    '!text-[#FFD700] font-semibold underline decoration-[#FFD700] decoration-2 underline-offset-[6px]',
}

export function Navbar({ currentUser }: NavbarProps) {
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)

  async function handleLogout() {
    await logoutStudent()
    setMobileOpen(false)
    await router.invalidate()
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#4F1A85]/60 bg-[#330066] text-white shadow-[0_6px_20px_-8px_rgba(20,17,29,0.35)]">
      <div className="mx-auto flex h-16 max-w-[1344px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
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
          className="hidden items-center gap-1 text-sm font-medium text-white/90 md:flex"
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
          {currentUser && (
            <Link
              to="/dashboard"
              className={NAV_LINK_CLASS}
              activeProps={NAV_ACTIVE_PROPS}
            >
              Dashboard
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {currentUser ? (
            <div className="hidden items-center gap-2.5 md:flex">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline-[#FFD700]"
              >
                <span>{currentUser.name}</span>
                <span className="border-l border-white/25 pl-2 font-mono text-xs text-[#FFE875]">
                  {shortCampusName(currentUser.campus)}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="cursor-pointer rounded-full border border-white/35 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline-[#FFD700]"
              >
                Sign out
              </button>
            </div>
          ) : (
            <>
              <div className="hidden items-center gap-2 md:flex">
                <Link
                  to="/login"
                  className="rounded-md px-3.5 py-2 text-sm font-semibold text-white/90 transition-colors hover:bg-white/10 hover:text-[#FFD700] focus-visible:outline-[#FFD700]"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-[#FFD700] px-5 py-2 text-sm font-bold text-[#330066] transition-colors hover:bg-[#F0C800] focus-visible:outline-white"
                >
                  Register
                </Link>
              </div>
              <Link
                to="/register"
                className="inline-flex rounded-full bg-[#FFD700] px-3.5 py-1.5 text-xs font-bold text-[#330066] transition-colors hover:bg-[#F0C800] focus-visible:outline-white md:hidden"
              >
                Register
              </Link>
            </>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/15 focus-visible:outline-[#FFD700] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/15 bg-[#330066] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1.5 text-sm font-semibold text-white">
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
            {currentUser ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md px-3 py-2 text-[#FFD700] transition-colors hover:bg-white/10 focus-visible:outline-[#FFD700]"
                >
                  Dashboard ({shortCampusName(currentUser.campus)})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 w-full cursor-pointer rounded-full border border-white/35 py-2.5 text-center text-xs font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline-[#FFD700]"
                >
                  Sign out
                </button>
              </>
            ) : (
              <div className="mt-2 flex flex-col gap-2 border-t border-white/15 pt-3">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-full border border-white/35 px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-[#FFD700]"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-full bg-[#FFD700] px-4 py-2.5 text-center text-sm font-bold text-[#330066] transition-colors hover:bg-[#F0C800] focus-visible:outline-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
