import { Link } from 'react-router-dom';
import { SafeTraceLogo } from './Logo';

const FOOTER_LINKS = [
  { to: '/report', label: 'Report Anonymously' },
  { to: '/analytics', label: 'Community Trends' },
  { to: '/recovery', label: 'Get Support' },
  { to: '/about', label: 'About' },
];

export function Footer() {
  return (
    <footer className="border-t border-[#E2DACB] bg-[#F2ECE1]">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-start md:justify-between lg:px-8">
        <div className="max-w-sm">
          <Link to="/" aria-label="SafeTrace home" className="inline-block">
            <SafeTraceLogo size="sm" />
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-[#5C584F]">
            Anonymous, privacy-first reporting and recovery support for safer communities.
          </p>
        </div>

        <nav aria-label="Footer" className="flex flex-col gap-2.5 text-sm sm:flex-row sm:gap-8">
          {FOOTER_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="text-[#5C584F] hover:text-[#1B1A17] transition-colors whitespace-nowrap"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="border-t border-[#E2DACB]">
        <p className="mx-auto max-w-[1200px] px-4 py-4 text-sm text-[#5C584F] sm:px-6 lg:px-8">
          In an emergency, call <strong className="text-[#1B1A17]">1122</strong> (Rescue) or{' '}
          <strong className="text-[#1B1A17]">15</strong> (Police). SafeTrace is not an emergency
          service.
        </p>
      </div>
    </footer>
  );
}
