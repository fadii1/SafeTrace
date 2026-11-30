import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import { SafeTraceLogo } from './Logo';
import { useSafeTrace } from '../context/SafeTraceContext';

const NAV_ITEMS = [
  { to: '/analytics', label: 'Community Trends' },
  { to: '/recovery', label: 'Get Support' },
  { to: '/about', label: 'About' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { currentUser } = useSafeTrace();

  // Moderators reach the panel at /login. The link only appears once they are signed in,
  // so citizens never see a login prompt on the public site.
  const navItems =
    currentUser?.role === 'admin' ? [...NAV_ITEMS, { to: '/admin', label: 'Admin Panel' }] : NAV_ITEMS;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2DACB] bg-[#FFFFFF]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-6 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="shrink-0 rounded-md"
          aria-label="SafeTrace home"
          onClick={() => setMobileOpen(false)}
        >
          <SafeTraceLogo />
        </Link>

        <nav className="hidden md:flex items-center gap-8" aria-label="Primary">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `relative py-1.5 text-[15px] font-medium whitespace-nowrap transition-colors ${
                  isActive ? 'text-[#1B1A17]' : 'text-[#5C584F] hover:text-[#1B1A17]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{item.label}</span>
                  <span
                    className={`absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#1F4E46] transition-transform origin-left ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                    aria-hidden="true"
                  />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/report"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#1F4E46] px-5 py-2.5 text-[15px] font-semibold text-[#FFFFFF] whitespace-nowrap transition-colors hover:bg-[#163A34]"
          >
            <span>Report Anonymously</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#E2DACB] bg-[#F2ECE1] text-[#1B1A17] md:hidden"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-nav"
          className="border-t border-[#E2DACB] bg-[#FBF9F5] px-4 py-4 md:hidden"
          aria-label="Mobile"
        >
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3.5 py-3 text-base font-medium ${
                    isActive
                      ? 'bg-[#F2ECE1] text-[#1F4E46] font-semibold'
                      : 'text-[#1B1A17] hover:bg-[#F2ECE1]/60'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/report"
              onClick={() => setMobileOpen(false)}
              className="mt-3 flex items-center justify-center gap-1.5 rounded-full bg-[#1F4E46] px-5 py-3 text-base font-semibold text-[#FFFFFF] hover:bg-[#163A34]"
            >
              <span>Report Anonymously</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
