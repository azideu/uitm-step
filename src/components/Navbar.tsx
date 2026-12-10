import { Link, useRouter } from '@tanstack/react-router'
import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import type { AuthUser } from '../server/auth'
import { logoutStudent } from '../server/auth'
import { shortCampusName } from '../lib/uitm'

interface NavbarProps {
  currentUser: AuthUser | null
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
    <header className="sticky top-0 z-40 border-b border-[#E5DFEF] bg-white">
      <div className="mx-auto flex h-[76px] max-w-[1344px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <Link to="/" className="flex shrink-0 items-center gap-2.5 text-left sm:gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#330066] p-1.5 sm:h-11 sm:w-11">
            <img
              src="/images/STEP.svg"
              alt="UiTM STEP mark"
              className="h-full w-full object-contain"
            />
          </span>
          <div className="leading-tight">
            <div className="font-brand text-[20px] font-bold tracking-tight text-[#14111D] sm:text-[23px]">
              UiTM STEP
            </div>
            <div className="hidden text-[11px] font-medium text-[#5C4E73] sm:block">
              Student Talent Empowerment Platform
            </div>
          </div>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-8 text-[14px] font-medium text-[#1B112B] md:flex"
        >
          <Link
            to="/marketplace"
            search={{ search: '', campus: undefined, tag: '', page: 1 }}
            className="transition-colors hover:text-[#330066]"
            activeProps={{
              className:
                'font-semibold text-[#330066] underline decoration-[#B89200] decoration-2 underline-offset-[6px]',
            }}
          >
            Marketplace
          </Link>
          <Link
            to="/how-it-works"
            className="transition-colors hover:text-[#330066]"
            activeProps={{
              className:
                'font-semibold text-[#330066] underline decoration-[#B89200] decoration-2 underline-offset-[6px]',
            }}
          >
            How It Works
          </Link>
          <Link
            to="/guides"
            className="transition-colors hover:text-[#330066]"
            activeProps={{
              className:
                'font-semibold text-[#330066] underline decoration-[#B89200] decoration-2 underline-offset-[6px]',
            }}
          >
            Guides
          </Link>
          {currentUser && (
            <Link
              to="/dashboard"
              className="transition-colors hover:text-[#330066]"
              activeProps={{
                className:
                  'font-semibold text-[#330066] underline decoration-[#B89200] decoration-2 underline-offset-[6px]',
              }}
            >
              Dashboard
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          {currentUser ? (
            <div className="hidden items-center gap-2.5 md:flex">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-full border border-[#DCD3EC] bg-[#F2EFF7] px-3.5 py-2 text-xs font-semibold text-[#330066]"
              >
                <span>{currentUser.name}</span>
                <span className="border-l border-[#DCD3EC] pl-2 font-mono text-[11px] text-[#4B3D60]">
                  {shortCampusName(currentUser.campus)}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="cursor-pointer rounded-full border border-[#330066] bg-white px-4 py-2 text-xs font-semibold text-[#330066] transition-colors hover:bg-[#330066] hover:text-white"
              >
                Sign out
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex rounded-full bg-[#330066] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#24004A] sm:px-5 sm:py-2.5 sm:text-[13px]"
            >
              <span className="sm:hidden">Sign in</span>
              <span className="hidden sm:inline">
                Sign in with @student.uitm.edu.my
              </span>
            </Link>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#E2DAEE] bg-white text-[#330066] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E5DFEF] bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3 text-sm font-semibold text-[#1B112B]">
            <Link
              to="/marketplace"
              search={{ search: '', campus: undefined, tag: '', page: 1 }}
              onClick={() => setMobileOpen(false)}
              className="py-1.5 hover:text-[#330066]"
            >
              Marketplace
            </Link>
            <Link
              to="/how-it-works"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 hover:text-[#330066]"
            >
              How It Works
            </Link>
            <Link
              to="/guides"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 hover:text-[#330066]"
            >
              Guides
            </Link>
            {currentUser ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-[#330066]"
                >
                  Dashboard ({shortCampusName(currentUser.campus)})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 w-full cursor-pointer rounded-full border border-[#330066] py-2 text-center text-xs font-semibold text-[#330066]"
                >
                  Sign out
                </button>
              </>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="mt-1 block rounded-full bg-[#330066] px-4 py-2.5 text-center text-xs font-semibold text-white"
              >
                Sign in with @student.uitm.edu.my
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
