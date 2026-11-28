import { Link } from 'react-router-dom';
import { SafeTraceLogo } from './Logo';

export function Footer() {
  return (
    <footer className="border-t border-[#E2DACB] bg-[#F2ECE1]">
      <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <Link to="/" aria-label="SafeTrace Home">
              <SafeTraceLogo size="sm" />
            </Link>
            <span className="hidden h-4 w-px bg-[#D6CEBD] sm:inline-block" aria-hidden="true" />
            <p className="text-sm text-[#5C584F]">
              Alert <span className="mx-1.5 text-[#1F4E46]" aria-hidden="true">·</span> Support{' '}
              <span className="mx-1.5 text-[#1F4E46]" aria-hidden="true">·</span> Prevent
            </p>
          </div>

          <nav
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#5C584F]"
            aria-label="Footer Navigation"
          >
            <Link to="/report" className="hover:text-[#1B1A17] transition-colors whitespace-nowrap">
              Report Activity
            </Link>
            <Link to="/analytics" className="hover:text-[#1B1A17] transition-colors whitespace-nowrap">
              Analytics
            </Link>
            <Link to="/recovery" className="hover:text-[#1B1A17] transition-colors whitespace-nowrap">
              Recovery Support
            </Link>
            <Link to="/about" className="hover:text-[#1B1A17] transition-colors whitespace-nowrap">
              About
            </Link>
            <Link to="/admin" className="hover:text-[#1B1A17] transition-colors whitespace-nowrap">
              Admin
            </Link>
          </nav>

          <p className="text-sm font-medium text-[#1B1A17]">
            A Healthier Community. A Safer Tomorrow.
          </p>
        </div>
      </div>
    </footer>
  );
}
