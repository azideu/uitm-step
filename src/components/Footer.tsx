import { Link } from '@tanstack/react-router'
import { Separator } from '@/components/ui/separator'
import { CANONICAL_APP_NAME, SUPPORT_EMAIL } from '../lib/uitm'

export function Footer() {
  return (
    <footer className="bg-white text-[#14111D]">
      <Separator className="bg-[#E5DFEF]" />
      <div className="mx-auto grid max-w-[1344px] gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1fr] lg:px-10">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#330066] p-1">
              <img
                src="/images/STEP.svg"
                alt="UiTM STEP"
                className="h-full w-full object-contain"
              />
            </span>
            <span className="font-brand text-base font-bold text-[#330066]">
              {CANONICAL_APP_NAME}
            </span>
          </div>
          <p className="mt-2.5 max-w-sm text-xs leading-relaxed text-[#4B3D60]">
            A student service marketplace for all 34 UiTM campuses.
          </p>
        </div>

        <nav aria-label="Platform links" className="space-y-2.5">
          <h2 className="text-xs font-bold text-[#14111D]">Platform</h2>
          <ul className="space-y-2 text-xs font-semibold text-[#330066]">
            <li>
              <Link
                to="/marketplace"
                search={{ search: '', campus: undefined, tag: '', page: 1 }}
                className="underline-offset-4 hover:underline"
              >
                Marketplace
              </Link>
            </li>
            <li>
              <Link
                to="/how-it-works"
                className="underline-offset-4 hover:underline"
              >
                How It Works
              </Link>
            </li>
            <li>
              <Link to="/guides" className="underline-offset-4 hover:underline">
                Student Guides
              </Link>
            </li>
            <li>
              <Link to="/about" className="underline-offset-4 hover:underline">
                About
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="Support links" className="space-y-2.5">
          <h2 className="text-xs font-bold text-[#14111D]">Support</h2>
          <ul className="space-y-2 text-xs font-semibold text-[#330066]">
            <li>
              <Link to="/faq" className="underline-offset-4 hover:underline">
                FAQ
              </Link>
            </li>
            <li>
              <Link
                to="/feedback"
                className="underline-offset-4 hover:underline"
              >
                Send Feedback
              </Link>
            </li>
            <li>
              <Link
                to="/register"
                className="underline-offset-4 hover:underline"
              >
                Verify Student Email
              </Link>
            </li>
            <li>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="font-mono text-[#4B3D60] underline-offset-4 hover:text-[#330066] hover:underline"
              >
                {SUPPORT_EMAIL}
              </a>
            </li>
          </ul>
        </nav>

        <nav aria-label="Legal links" className="space-y-2.5">
          <h2 className="text-xs font-bold text-[#14111D]">Legal</h2>
          <ul className="space-y-2 text-xs font-semibold text-[#330066]">
            <li>
              <Link to="/terms" className="underline-offset-4 hover:underline">
                Terms of Service
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="underline-offset-4 hover:underline">
                Privacy Policy
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  )
}
