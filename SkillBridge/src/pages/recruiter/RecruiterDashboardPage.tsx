import { BarChart3, PlusCircle, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PortalLayout } from '../../components/PortalLayout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useToast } from '../../context/ToastContext.tsx';
import type { AnalyticsSummary, Application, Job } from '../../types.ts';
import {
  formatDate,
  formatRelativeTime,
  getApplicationStatusStyle,
  getModerationStatusStyle,
} from '../../utils/format.ts';

export function RecruiterDashboardPage() {
  const { user, company, apiFetch } = useAuth();
  const { notify } = useToast();

  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [myJobs, setMyJobs] = useState<Job[]>([]);
  const [applicants, setApplicants] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiFetch<AnalyticsSummary>('/api/analytics/dashboard'),
      apiFetch<{ items: Job[] }>('/api/jobs/mine'),
      apiFetch<{ items: Application[] }>('/api/applications/recruiter'),
    ])
      .then(([ana, jobsRes, appsRes]) => {
        setAnalytics(ana);
        setMyJobs(jobsRes.items);
        setApplicants(appsRes.items);
      })
      .catch((err) => {
        notify('Unable to load dashboard', 'error', err instanceof Error ? err.message : undefined);
      })
      .finally(() => setLoading(false));
  }, [apiFetch, notify]);

  const maxPipeline = Math.max(1, ...(analytics?.statusBreakdown.map((s) => s.count) || [1]));

  return (
    <PortalLayout
      breadcrumb="Dashboard"
      title={`Hiring Console · ${company?.name || user?.name}`}
      subtitle="Manage active job listings, review candidate pipelines, and track recruitment metrics."
      actions={
        <Link
          to="/recruiter/post-job"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 whitespace-nowrap"
        >
          <PlusCircle className="w-4 h-4" />
          Post New Opportunity
        </Link>
      }
    >
      <div className="space-y-6">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-24 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(analytics?.kpis || []).map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
              >
                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">{kpi.label}</p>
                <p className="mt-1.5 font-mono text-2xl font-bold text-[#172554] dark:text-white tabular-nums">
                  {kpi.value}
                </p>
                <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">{kpi.subtext}</p>
              </div>
            ))}
          </div>
        )}

        {analytics && (
          <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E2E8F0] dark:border-slate-800">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#2563EB]" />
                <h2 className="text-base font-bold text-[#172554] dark:text-white">
                  Recruitment Pipeline Breakdown
                </h2>
              </div>
              <Link
                to="/analytics"
                className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
              >
                Detailed Analytics
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-4">
              {analytics.statusBreakdown.map((item) => {
                const pct = Math.round((item.count / maxPipeline) * 100);
                return (
                  <div key={item.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#64748B] dark:text-slate-400 truncate">
                        {item.label}
                      </span>
                      <span className="font-mono font-bold text-[#0F172A] dark:text-white tabular-nums">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] dark:border-slate-800 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-[#2563EB] dark:bg-blue-500 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0] dark:border-slate-800">
              <h2 className="text-base font-bold text-[#172554] dark:text-white">
                Job &amp; Internship Management
              </h2>
              <Link
                to="/recruiter/applicants"
                className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
              >
                Manage All
              </Link>
            </div>

            {loading ? (
              <p className="py-8 text-center text-xs text-[#64748B]">Loading postings...</p>
            ) : myJobs.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm text-[#64748B] dark:text-slate-400">
                  No opportunities posted yet.
                </p>
                <Link
                  to="/recruiter/post-job"
                  className="inline-block px-4 py-2 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold"
                >
                  Post First Role
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] dark:border-slate-800 text-[11px] font-semibold text-[#64748B] dark:text-slate-400">
                      <th className="py-3 pr-4">Role</th>
                      <th className="py-3 px-3">Moderation</th>
                      <th className="py-3 px-3">State</th>
                      <th className="py-3 px-3 text-right">Applicants</th>
                      <th className="py-3 pl-3 text-right">Deadline</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]/80 dark:divide-slate-800 text-xs">
                    {myJobs.slice(0, 6).map((job) => (
                      <tr key={job.id} className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40">
                        <td className="py-3 pr-4">
                          <Link
                            to={`/recruiter/jobs/${job.id}/edit`}
                            className="font-semibold text-[#0F172A] dark:text-slate-100 hover:text-[#2563EB] dark:hover:text-blue-400"
                          >
                            {job.title}
                          </Link>
                          <p className="text-[11px] text-[#64748B] mt-0.5">
                            {job.jobType} · {job.workMode}
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[11px] font-medium capitalize ${getModerationStatusStyle(
                              job.moderationStatus
                            )}`}
                          >
                            {job.moderationStatus}
                          </span>
                        </td>
                        <td className="py-3 px-3 capitalize text-[#64748B] dark:text-slate-300">
                          {job.lifecycleStatus}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#0F172A] dark:text-white">
                          {job.applicantCount ?? 0}
                        </td>
                        <td className="py-3 pl-3 text-right tabular-nums text-[#64748B]">
                          {formatDate(job.deadline)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0] dark:border-slate-800">
              <h2 className="text-base font-bold text-[#172554] dark:text-white">
                Recent Applicants
              </h2>
              <Link
                to="/recruiter/applicants"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
              >
                <Users className="w-3.5 h-3.5" />
                Review Queue
              </Link>
            </div>

            {applicants.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#64748B] dark:text-slate-400">
                Incoming student applications will appear here.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]/80 dark:divide-slate-800">
                {applicants.slice(0, 6).map((app) => (
                  <div key={app.id} className="py-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100 truncate">
                        {app.student?.name || 'Candidate'}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-slate-400 truncate mt-0.5">
                        {app.job?.title} · {formatRelativeTime(app.updatedAt)}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold shrink-0 ${getApplicationStatusStyle(
                        app.status
                      )}`}
                    >
                      {app.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
