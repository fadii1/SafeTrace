import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { SafeTraceLogo } from './Logo';
import { useSafeTrace } from '../context/SafeTraceContext';

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/report', label: 'Report Activity' },
  { to: '/analytics', label: 'Analytics' },
  { to: '/recovery', label: 'Recovery Support' },
  { to: '/about', label: 'About' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { currentUser } = useSafeTrace();
  const location = useLocation();

  const isAdmin = currentUser?.role === 'admin';

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2DACB] bg-[#FFFFFF]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          to="/"
          className="whitespace-nowrap shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-[#1F4E46]"
          aria-label="SafeTrace Home"
          onClick={() => setMobileOpen(false)}
        >
          <SafeTraceLogo />
        </Link>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive
                    ? 'text-[#1B1A17]'
                    : 'text-[#5C584F] hover:text-[#1B1A17]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{item.label}</span>
                  <span
                    className={`absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#1F4E46] transition-transform duration-150 origin-left ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                    aria-hidden="true"
                  />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: 1 primary action + mobile menu button */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={isAdmin ? '/admin' : '/login'}
            className={`hidden sm:inline-flex items-center justify-center rounded-full border px-5 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-all duration-150 ${
              ['/admin', '/login', '/signup'].includes(location.pathname)
                ? 'border-[#1F4E46] bg-[#1F4E46] text-[#FFFFFF]'
                : 'border-[#D9D0BF] bg-[#F2ECE1] text-[#1B1A17] hover:border-[#1F4E46] hover:bg-[#E8DFD0]'
            }`}
          >
            {isAdmin ? 'Admin Panel' : 'Admin Login'}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#E2DACB] bg-[#F2ECE1] text-[#1B1A17] lg:hidden hover:border-[#1F4E46] transition-colors"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          className="border-t border-[#E2DACB] bg-[#FBF9F5] px-4 py-4 lg:hidden"
          aria-label="Mobile Navigation"
        >
          <div className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#F2ECE1] text-[#1F4E46] font-semibold'
                      : 'text-[#5C584F] hover:bg-[#F2ECE1]/60 hover:text-[#1B1A17]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="mt-2 pt-2 border-t border-[#E2DACB]">
              <Link
                to={isAdmin ? '/admin' : '/login'}
                onClick={() => setMobileOpen(false)}
                className="flex w-full items-center justify-center rounded-full border border-[#1F4E46] bg-[#1F4E46] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#163A34] transition-colors"
              >
                {isAdmin ? 'Admin Panel' : 'Admin Login'}
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
