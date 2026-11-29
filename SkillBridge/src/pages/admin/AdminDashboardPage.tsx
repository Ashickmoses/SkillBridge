import {
  Activity,
  BarChart3,
  Building2,
  Check,
  ShieldAlert,
  ShieldPlus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PortalLayout } from '../../components/PortalLayout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useToast } from '../../context/ToastContext.tsx';
import type { AnalyticsSummary, Job, SafeUser } from '../../types.ts';
import {
  formatDate,
  formatRelativeTime,
  formatSalary,
  getModerationStatusStyle,
} from '../../utils/format.ts';

interface AdminUserRow extends SafeUser {
  companyName?: string;
}

export function AdminDashboardPage() {
  const { user, apiFetch } = useAuth();
  const { notify } = useToast();

  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [recruiters, setRecruiters] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ana, jobsRes, usersRes] = await Promise.all([
        apiFetch<AnalyticsSummary>('/api/analytics/dashboard'),
        apiFetch<{ items: Job[] }>('/api/admin/jobs'),
        apiFetch<{ items: AdminUserRow[] }>('/api/admin/users'),
      ]);
      setAnalytics(ana);
      setJobs(jobsRes.items);
      setRecruiters(usersRes.items.filter((u) => u.role === 'recruiter'));
    } catch (err) {
      notify('Unable to load admin console', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [apiFetch, notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleModerate = async (jobId: string, moderationStatus: 'approved' | 'rejected') => {
    try {
      await apiFetch(`/api/admin/jobs/${jobId}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ moderationStatus }),
      });
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, moderationStatus } : j))
      );
      notify(`Job ${moderationStatus}`, 'success');
      loadData();
    } catch (err) {
      notify('Moderation failed', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const handleToggleRecruiterVerification = async (rec: AdminUserRow) => {
    try {
      const res = await apiFetch<{ user: AdminUserRow }>(`/api/admin/users/${rec.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ verified: !rec.verified }),
      });
      if (res.user) {
        setRecruiters((prev) =>
          prev.map((r) => (r.id === rec.id ? { ...r, ...res.user } : r))
        );
      }
      notify(rec.verified ? 'Verification revoked' : 'Recruiter verified', 'success');
    } catch (err) {
      notify('Update failed', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    try {
      await apiFetch(`/api/jobs/${jobId}`, { method: 'DELETE' });
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
      notify('Listing removed', 'info');
      loadData();
    } catch (err) {
      notify('Delete failed', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const pendingJobs = jobs.filter((j) => j.moderationStatus === 'pending');

  return (
    <PortalLayout
      breadcrumb="Overview"
      title={user?.role === 'super_admin' ? 'Super Admin Command Console' : 'Administrator Command Console'}
      subtitle="Monitor user statistics, verify recruiters, approve job postings, and review platform analytics."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/analytics"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <BarChart3 className="w-4 h-4" />
            Platform Analytics
          </Link>
          <Link
            to="/admin/users"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 whitespace-nowrap"
          >
            {user?.role === 'super_admin' ? (
              <ShieldPlus className="w-4 h-4" />
            ) : (
              <Users className="w-4 h-4" />
            )}
            {user?.role === 'super_admin' ? 'Manage Users & Admins' : 'Manage Users & Content'}
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className="h-24 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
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
          <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#172554] dark:text-slate-100">
                Sample Catalog vs. Live User Data Breakdown
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                {analytics.isSampleDisclosure}
              </p>
            </div>
            <div className="flex flex-wrap gap-6 text-xs font-mono tabular-nums shrink-0">
              <div>
                <p className="text-[#64748B]">Users</p>
                <p className="font-semibold text-[#0F172A] dark:text-white">
                  {analytics.sampleVsLive.liveUsers} live · {analytics.sampleVsLive.sampleUsers} sample
                </p>
              </div>
              <div>
                <p className="text-[#64748B]">Jobs</p>
                <p className="font-semibold text-[#0F172A] dark:text-white">
                  {analytics.sampleVsLive.liveJobs} live · {analytics.sampleVsLive.sampleJobs} sample
                </p>
              </div>
              <div>
                <p className="text-[#64748B]">Applications</p>
                <p className="font-semibold text-[#0F172A] dark:text-white">
                  {analytics.sampleVsLive.liveApplications} live ·{' '}
                  {analytics.sampleVsLive.sampleApplications} sample
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-600" />
                  <h2 className="text-base font-bold text-[#172554] dark:text-white">
                    Pending Job Approval Queue ({pendingJobs.length})
                  </h2>
                </div>
                <Link
                  to="/admin/users?tab=jobs"
                  className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                >
                  Manage All Jobs
                </Link>
              </div>

              {loading ? (
                <p className="p-8 text-center text-xs text-[#64748B]">Loading moderation queue...</p>
              ) : pendingJobs.length === 0 ? (
                <p className="p-8 text-center text-sm text-[#64748B] dark:text-slate-400">
                  All submitted job postings have been reviewed.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]/80 dark:divide-slate-800">
                  {pendingJobs.map((job) => (
                    <div
                      key={job.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-[#0F172A] dark:text-slate-100">
                            {job.title}
                          </p>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[11px] font-medium capitalize ${getModerationStatusStyle(
                              job.moderationStatus
                            )}`}
                          >
                            {job.moderationStatus}
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1 tabular-nums">
                          {job.company?.name} · {job.jobType} · {job.location} · {formatSalary(job)} ·
                          Submitted {formatDate(job.createdAt)}
                        </p>
                        <p className="text-xs text-[#64748B] dark:text-slate-300 mt-2 line-clamp-2 max-w-2xl">
                          {job.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleModerate(job.id, 'approved')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleModerate(job.id, 'rejected')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-50 dark:hover:bg-amber-950/40"
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteJob(job.id)}
                          aria-label="Remove job"
                          className="p-1.5 rounded-md border border-rose-200 dark:border-rose-900 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#172554] dark:text-blue-400" />
                  <h2 className="text-base font-bold text-[#172554] dark:text-white">
                    Recruiter Verification &amp; Management
                  </h2>
                </div>
                <Link
                  to="/admin/users?role=recruiter"
                  className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                >
                  All Recruiters ({recruiters.length})
                </Link>
              </div>

              {loading ? (
                <p className="p-6 text-center text-xs text-[#64748B]">Loading recruiters...</p>
              ) : recruiters.length === 0 ? (
                <p className="p-6 text-center text-xs text-[#64748B]">
                  No recruiter accounts registered yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/50 text-[11px] font-semibold text-[#64748B]">
                        <th className="py-2.5 px-4">Recruiter</th>
                        <th className="py-2.5 px-4">Organization</th>
                        <th className="py-2.5 px-4">Account</th>
                        <th className="py-2.5 px-4 text-right">Verification</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]/80 dark:divide-slate-800 text-xs">
                      {recruiters.slice(0, 5).map((rec) => (
                        <tr key={rec.id} className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-[#0F172A] dark:text-slate-100">
                              {rec.name}
                            </p>
                            <p className="text-[11px] text-[#64748B]">{rec.email}</p>
                          </td>
                          <td className="py-3 px-4 text-[#64748B] dark:text-slate-300">
                            {rec.companyName || '—'}
                          </td>
                          <td className="py-3 px-4 capitalize text-[#0F172A] dark:text-slate-200">
                            {rec.status}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleToggleRecruiterVerification(rec)}
                              className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors ${
                                rec.verified
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                              }`}
                            >
                              {rec.verified ? 'Verified' : 'Verify Recruiter'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden h-fit">
            <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#2563EB]" />
                <h2 className="text-base font-bold text-[#172554] dark:text-white">
                  Recent Platform Activities
                </h2>
              </div>
              <Link
                to="/analytics"
                className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
              >
                Analytics
              </Link>
            </div>

            {loading ? (
              <p className="p-6 text-center text-xs text-[#64748B]">Loading activity feed...</p>
            ) : !analytics?.recentActivities.length ? (
              <p className="p-6 text-center text-xs text-[#64748B]">No recent platform activity.</p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]/80 dark:divide-slate-800">
                {analytics.recentActivities.map((act) => (
                  <div key={act.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-100 truncate">
                        {act.title}
                      </p>
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate mt-0.5">
                        {act.detail}
                        {act.isSample ? ' · Sample' : ''}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-[#64748B] shrink-0">
                      {formatRelativeTime(act.timestamp)}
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
