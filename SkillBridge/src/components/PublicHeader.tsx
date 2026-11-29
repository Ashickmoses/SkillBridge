import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { dashboardPathForRole } from '../utils/format.ts';

export function PublicHeader() {
  const { user } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: 'Jobs', to: '/jobs' },
    { label: 'Internships', to: '/internships' },
    { label: user ? 'Analytics' : 'About', to: user ? '/analytics' : '/about' },
    { label: user ? 'Dashboard' : 'Sign In', to: user ? dashboardPathForRole(user.role) : '/login' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white dark:bg-slate-950 border-b border-[#E2E8F0] dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-15 flex items-center justify-between gap-8">
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-tight text-[#172554] dark:text-white whitespace-nowrap shrink-0"
        >
          SkillBridge
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#64748B] dark:text-slate-300"
        >
          {navItems.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#0F172A] dark:hover:text-white ${
                  active
                    ? 'text-[#172554] dark:text-white underline underline-offset-8 decoration-2 decoration-[#2563EB]'
                    : ''
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={user ? dashboardPathForRole(user.role) : '/register'}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-md bg-[#172554] dark:bg-[#2563EB] text-white hover:bg-[#1E3A8A] dark:hover:bg-blue-500 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            {user ? 'Open Workspace' : 'Create Account'}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 rounded-md border border-[#E2E8F0] dark:border-slate-800 text-[#0F172A] dark:text-slate-200"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block py-2 text-sm font-medium text-[#0F172A] dark:text-slate-200"
            >
              {item.label}
            </Link>
          ))}
          <Link
            to={user ? dashboardPathForRole(user.role) : '/register'}
            onClick={() => setMobileOpen(false)}
            className="block w-full text-center px-4 py-2.5 text-sm font-semibold rounded-md bg-[#172554] dark:bg-[#2563EB] text-white"
          >
            {user ? 'Open Workspace' : 'Create Account'}
          </Link>
        </div>
      )}
    </header>
  );
}
