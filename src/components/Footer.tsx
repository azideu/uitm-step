import { Link } from '@tanstack/react-router'
import { Separator } from '@/components/ui/separator'
import { CANONICAL_FULL_NAME, SUPPORT_EMAIL } from '../lib/uitm'

export function Footer() {
  return (
    <footer className="bg-white text-[#14111D]">
      <Separator className="bg-[#E5DFEF]" />
      <div className="mx-auto flex max-w-[1344px] flex-col justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center lg:px-10">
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
              {CANONICAL_FULL_NAME}
            </span>
          </div>
          <p className="mt-2 max-w-xl text-xs leading-relaxed text-[#4B3D60]">
            Verified peer-to-peer student services across all 34 Universiti
            Teknologi MARA campuses, priced in MYR (RM) and gated to{' '}
            <span className="font-mono text-[#330066]">@student.uitm.edu.my</span>{' '}
            accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-[#330066]">
          <Link
            to="/marketplace"
            search={{ search: '', campus: undefined, tag: '', page: 1 }}
            className="underline-offset-4 hover:underline"
          >
            Marketplace
          </Link>
          <Link to="/how-it-works" className="underline-offset-4 hover:underline">
            How It Works
          </Link>
          <Link to="/guides" className="underline-offset-4 hover:underline">
            Student Guides
          </Link>
          <Link to="/register" className="underline-offset-4 hover:underline">
            Verify Student Email
          </Link>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-mono text-[#4B3D60] hover:text-[#330066]"
          >
            {SUPPORT_EMAIL}
          </a>
        </div>
      </div>
    </footer>
  )
}
