import { Clock, Search, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PortalLayout } from '../../components/PortalLayout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useToast } from '../../context/ToastContext.tsx';
import type { Application } from '../../types.ts';
import { formatDate, formatSalary, getApplicationStatusStyle } from '../../utils/format.ts';

const STATUS_TABS = ['All', 'Applied', 'Under Review', 'Shortlisted', 'Selected', 'Rejected'] as const;

export function ApplicationTrackingPage() {
  const { apiFetch } = useAuth();
  const { notify } = useToast();

  const [applications, setApplications] = useState<Application[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadApps = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ items: Application[] }>('/api/applications/me');
      setApplications(data.items);
    } catch (err) {
      notify('Unable to load applications', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [apiFetch, notify]);

  useEffect(() => {
    loadApps();
  }, [loadApps]);

  const handleWithdraw = async (id: string) => {
    try {
      await apiFetch(`/api/applications/${id}`, { method: 'DELETE' });
      setApplications((prev) => prev.filter((a) => a.id !== id));
      notify('Application withdrawn', 'info');
    } catch (err) {
      notify('Cannot withdraw', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const filtered = applications.filter((a) => {
    if (statusFilter !== 'All' && a.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        (a.job?.title || '').toLowerCase().includes(q) ||
        (a.company?.name || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <PortalLayout
      breadcrumb="Applications"
      title="Application Tracking & Timeline"
      subtitle="Monitor recruiter feedback and stage transitions for every submitted application."
    >
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800 w-fit max-w-full">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === tab
                    ? 'bg-white dark:bg-slate-900 text-[#172554] dark:text-white shadow-xs'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by role or company..."
              className="w-full pl-9 pr-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB]"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-48 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900" />
        ) : filtered.length === 0 ? (
          <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
            <p className="text-lg font-semibold text-[#172554] dark:text-white">
              No applications in this view
            </p>
            <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
              Explore open jobs and internships to submit your next application.
            </p>
            <Link
              to="/jobs"
              className="mt-4 inline-block px-4 py-2 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 transition-colors"
            >
              Browse Jobs
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((app) => (
              <div
                key={app.id}
                className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0] dark:border-slate-800">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link
                        to={`/jobs/${app.jobId}`}
                        className="text-lg font-semibold text-[#172554] dark:text-white hover:text-[#2563EB] dark:hover:text-blue-400 transition-colors"
                      >
                        {app.job?.title || 'Role'}
                      </Link>
                      <span
                        className={`px-2.5 py-0.5 rounded-md border text-xs font-semibold ${getApplicationStatusStyle(
                          app.status
                        )}`}
                      >
                        {app.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
                      {app.company?.name} · {app.job?.location} ·{' '}
                      {app.job ? formatSalary(app.job) : ''} · Applied {formatDate(app.createdAt)}
                    </p>
                  </div>

                  {app.status === 'Applied' && (
                    <button
                      type="button"
                      onClick={() => handleWithdraw(app.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#0F172A] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 shrink-0 transition-colors"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      Withdraw
                    </button>
                  )}
                </div>

                <div className="mt-4">
                  <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-300 mb-3 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#64748B]" />
                    Activity Timeline
                  </p>
                  <ol className="space-y-3 pl-4 border-l border-[#E2E8F0] dark:border-slate-800">
                    {app.timeline.map((evt, idx) => (
                      <li key={idx} className="relative pl-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#0F172A] dark:text-slate-100">
                            {evt.status}
                          </span>
                          <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                            {formatDate(evt.timestamp)}
                          </span>
                        </div>
                        {evt.note && (
                          <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                            {evt.note}
                          </p>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PortalLayout>
  );
}
