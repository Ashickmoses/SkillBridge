import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicFooter } from '../components/PublicFooter.tsx';
import { PublicHeader } from '../components/PublicHeader.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { dashboardPathForRole } from '../utils/format.ts';

export function NotFoundPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100">
      <PublicHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-md text-center">
          <p className="font-mono text-sm font-semibold text-[#2563EB] dark:text-blue-400">
            Error 404
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#172554] dark:text-white">
            Page not found
          </h1>
          <p className="mt-3 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
            The route you requested does not exist or may have moved. Return to the main portal or
            browse open opportunities.
          </p>
          <div className="mt-7 flex items-center justify-center gap-3">
            <Link
              to={user ? dashboardPathForRole(user.role) : '/'}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500"
            >
              <ArrowLeft className="w-4 h-4" />
              {user ? 'Back to Dashboard' : 'Return Home'}
            </Link>
            <Link
              to="/jobs"
              className="px-4 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
            >
              Browse Jobs
            </Link>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
