import { useEffect, useState } from 'react';
import { PortalLayout } from '../components/PortalLayout.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import type { AnalyticsSummary } from '../types.ts';
import { formatRelativeTime } from '../utils/format.ts';

export function AnalyticsPage() {
  const { apiFetch } = useAuth();
  const { notify } = useToast();
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<AnalyticsSummary>('/api/analytics/dashboard')
      .then(setData)
      .catch((err) => {
        notify('Analytics unavailable', 'error', err instanceof Error ? err.message : undefined);
      })
      .finally(() => setLoading(false));
  }, [apiFetch, notify]);

  const maxStatus = Math.max(1, ...(data?.statusBreakdown.map((s) => s.count) || [1]));
  const maxCat = Math.max(1, ...(data?.categoryBreakdown.map((c) => c.jobs) || [1]));

  return (
    <PortalLayout
      breadcrumb="Analytics"
      title="Hiring & Career Analytics"
      subtitle="Role-scoped metrics with explicit separation between live user records and sample catalog entries."
    >
      {loading || !data ? (
        <div className="h-72 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900" />
      ) : (
        <div className="space-y-6">
          <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-950/30 px-4 py-3 text-xs text-[#172554] dark:text-blue-200">
            {data.isSampleDisclosure} ({data.sampleVsLive.liveUsers} live users ·{' '}
            {data.sampleVsLive.sampleUsers} sample users · {data.sampleVsLive.liveJobs} live jobs ·{' '}
            {data.sampleVsLive.sampleJobs} sample jobs)
          </div>

          <div
            className={`grid grid-cols-1 sm:grid-cols-2 ${
              data.kpis.length >= 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
            } gap-4`}
          >
            {data.kpis.map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
              >
                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                  {kpi.label}
                </p>
                <p className="mt-1.5 font-mono text-2xl font-bold text-[#172554] dark:text-white tabular-nums">
                  {kpi.value}
                  {kpi.suffix || ''}
                </p>
                <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">{kpi.subtext}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <h2 className="text-base font-bold text-[#172554] dark:text-white">
                Application Pipeline Distribution
              </h2>
              <div className="mt-5 space-y-4">
                {data.statusBreakdown.map((item) => {
                  const pct = Math.round((item.count / maxStatus) * 100);
                  return (
                    <div key={item.label}>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="font-medium text-[#0F172A] dark:text-slate-300">
                          {item.label}
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-[#172554] dark:text-white">
                          {item.count}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] dark:border-slate-800 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-[#2563EB] dark:bg-blue-500 rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <h2 className="text-base font-bold text-[#172554] dark:text-white">
                Opportunities by Category
              </h2>
              <div className="mt-5 space-y-4">
                {data.categoryBreakdown.map((cat) => {
                  const pct = Math.round((cat.jobs / maxCat) * 100);
                  return (
                    <div key={cat.category}>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="font-medium text-[#0F172A] dark:text-slate-300">
                          {cat.category}
                        </span>
                        <span className="font-mono tabular-nums text-[#64748B] dark:text-slate-400">
                          {cat.jobs} roles · {cat.applications} apps
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] dark:border-slate-800 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-[#172554] dark:bg-slate-300 rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h2 className="text-base font-bold text-[#172554] dark:text-white pb-3 border-b border-[#E2E8F0] dark:border-slate-800">
              Recent Recorded Activity
            </h2>
            {data.recentActivities.length === 0 ? (
              <p className="py-6 text-xs text-[#64748B]">No recent activities recorded yet.</p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]/80 dark:divide-slate-800">
                {data.recentActivities.map((act) => (
                  <div key={act.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <p className="font-semibold text-[#0F172A] dark:text-slate-100">
                        {act.title}
                        {act.isSample ? ' · Sample' : ''}
                      </p>
                      <p className="text-[#64748B] dark:text-slate-400 mt-0.5">{act.detail}</p>
                    </div>
                    <span className="font-mono tabular-nums text-[#64748B] shrink-0">
                      {formatRelativeTime(act.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
