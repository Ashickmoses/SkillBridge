import { Github, Linkedin, Mail, Moon, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext.tsx';

export function PublicFooter() {
  const { theme, toggleTheme } = useTheme();

  return (
    <footer className="border-t border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5">
            <Link
              to="/"
              className="font-display text-base font-bold tracking-tight text-[#172554] dark:text-white"
            >
              SkillBridge
            </Link>
            <p className="mt-2.5 text-sm text-[#64748B] dark:text-slate-400 max-w-sm leading-relaxed">
              Career infrastructure built for university students, early-career talent,
              verified recruiters, and campus placement teams.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <a
                href="https://www.linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="SkillBridge on LinkedIn"
                className="p-2 rounded-md border border-[#E2E8F0] dark:border-slate-800 text-[#64748B] dark:text-slate-400 hover:text-[#172554] dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <Linkedin className="w-4 h-4" />
              </a>
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="SkillBridge on GitHub"
                className="p-2 rounded-md border border-[#E2E8F0] dark:border-slate-800 text-[#64748B] dark:text-slate-400 hover:text-[#172554] dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <Github className="w-4 h-4" />
              </a>
              <a
                href="mailto:support@skillbridge.edu"
                aria-label="Email SkillBridge"
                className="p-2 rounded-md border border-[#E2E8F0] dark:border-slate-800 text-[#64748B] dark:text-slate-400 hover:text-[#172554] dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-2">
            <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-3">
              Opportunities
            </p>
            <ul className="space-y-2.5 text-sm text-[#64748B] dark:text-slate-400">
              <li>
                <Link to="/jobs" className="hover:text-[#0F172A] dark:hover:text-white transition-colors">
                  Browse Jobs
                </Link>
              </li>
              <li>
                <Link to="/internships" className="hover:text-[#0F172A] dark:hover:text-white transition-colors">
                  Browse Internships
                </Link>
              </li>
              <li>
                <Link to="/register?role=recruiter" className="hover:text-[#0F172A] dark:hover:text-white transition-colors">
                  Recruiter Sign Up
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-3">
              Platform
            </p>
            <ul className="space-y-2.5 text-sm text-[#64748B] dark:text-slate-400">
              <li>
                <Link to="/about" className="hover:text-[#0F172A] dark:hover:text-white transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#0F172A] dark:hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#0F172A] dark:hover:text-white transition-colors">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-3">
              Legal &amp; Preferences
            </p>
            <ul className="space-y-2.5 text-sm text-[#64748B] dark:text-slate-400">
              <li>
                <Link to="/privacy" className="hover:text-[#0F172A] dark:hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-[#0F172A] dark:hover:text-white transition-colors">
                  Terms and Conditions
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex items-center gap-2 text-sm text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white transition-colors"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  <span>{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E2E8F0] dark:border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B] dark:text-slate-500">
          <p>© {new Date().getFullYear()} SkillBridge Career Portal. All rights reserved.</p>
          <p>Structured campus &amp; early-career hiring infrastructure.</p>
        </div>
      </div>
    </footer>
  );
}
