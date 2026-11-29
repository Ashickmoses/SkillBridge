import { Activity, Bookmark, Briefcase, CheckCircle2, FileText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { JobCard } from '../../components/JobCard.tsx';
import { PortalLayout } from '../../components/PortalLayout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useToast } from '../../context/ToastContext.tsx';
import type { AnalyticsSummary, Application, Job, SavedJob } from '../../types.ts';
import { formatRelativeTime, formatSalary, getApplicationStatusStyle } from '../../utils/format.ts';

export function StudentDashboardPage() {
  const { user, studentProfile, apiFetch } = useAuth();
  const { notify } = useToast();

  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [recommended, setRecommended] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiFetch<AnalyticsSummary>('/api/analytics/dashboard'),
      apiFetch<{ items: Job[] }>('/api/jobs/recommended'),
      apiFetch<{ items: Application[] }>('/api/applications/me'),
      apiFetch<{ items: SavedJob[] }>('/api/saved-jobs'),
    ])
      .then(([ana, rec, apps, savedRes]) => {
        setAnalytics(ana);
        setRecommended(rec.items);
        setApplications(apps.items);
        setSavedJobs(savedRes.items);
      })
      .catch((err) => {
        notify('Dashboard load issue', 'error', err instanceof Error ? err.message : undefined);
      })
      .finally(() => setLoading(false));
  }, [apiFetch, notify]);

  const handleToggleSave = async (jobId: string) => {
    try {
      const res = await apiFetch<{ saved: boolean }>(`/api/saved-jobs/${jobId}`, {
        method: 'POST',
      });
      setRecommended((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, isSaved: res.saved } : j))
      );
      if (res.saved) {
        const refreshed = await apiFetch<{ items: SavedJob[] }>('/api/saved-jobs');
        setSavedJobs(refreshed.items);
      } else {
        setSavedJobs((prev) => prev.filter((item) => item.jobId !== jobId));
      }
      notify(res.saved ? 'Job saved' : 'Bookmark removed', 'success');
    } catch (err) {
      notify('Unable to update bookmark', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const completion = studentProfile?.completionPercentage ?? 0;

  return (
    <PortalLayout
      breadcrumb="Dashboard"
      title={`Welcome back, ${user?.name || 'Student'}`}
      subtitle="Track your applications, profile readiness, saved roles, and skill-matched opportunities."
      actions={
        <Link
          to="/jobs"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 transition-colors whitespace-nowrap"
        >
          <Briefcase className="w-4 h-4" />
          Browse Opportunities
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
                  {kpi.suffix || ''}
                </p>
                <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">{kpi.subtext}</p>
              </div>
            ))}
          </div>
        )}

        <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex-1">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-bold text-[#172554] dark:text-white">
                Profile &amp; Resume Completion
              </h2>
              <span className="font-mono text-sm font-bold text-[#2563EB] dark:text-blue-400 tabular-nums">
                {completion}%
              </span>
            </div>
            <div className="mt-3 h-2 w-full rounded-full bg-[#F8FAFC] border border-[#E2E8F0] dark:border-slate-800 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-[#2563EB] transition-all duration-300"
                style={{ width: `${completion}%` }}
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B] dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2
                  className={`w-3.5 h-3.5 ${
                    (studentProfile?.skills.length || 0) >= 3
                      ? 'text-emerald-600'
                      : 'text-slate-400'
                  }`}
                />
                Skills ({studentProfile?.skills.length || 0}/3+)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2
                  className={`w-3.5 h-3.5 ${
                    (studentProfile?.education.length || 0) >= 1
                      ? 'text-emerald-600'
                      : 'text-slate-400'
                  }`}
                />
                Education
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileText
                  className={`w-3.5 h-3.5 ${
                    studentProfile?.resume ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                />
                {studentProfile?.resume ? studentProfile.resume.originalName : 'Resume not uploaded'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              to="/student/profile"
              className="px-4 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
            >
              Edit Profile
            </Link>
            <Link
              to="/student/resume"
              className="px-4 py-2 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500"
            >
              Manage Resume
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E2E8F0] dark:border-slate-800">
                <h2 className="text-base font-bold text-[#172554] dark:text-white">
                  Recent Applications
                </h2>
                <Link
                  to="/student/applications"
                  className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                >
                  View all
                </Link>
              </div>

              {loading ? (
                <div className="py-8 text-center text-xs text-[#64748B]">Loading applications...</div>
              ) : applications.length === 0 ? (
                <div className="py-8 text-center space-y-3">
                  <p className="text-sm text-[#64748B] dark:text-slate-400">
                    You have not applied to any opportunities yet.
                  </p>
                  <Link
                    to="/jobs"
                    className="inline-block px-4 py-2 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold"
                  >
                    Find Roles
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-[#E2E8F0]/80 dark:divide-slate-800">
                  {applications.slice(0, 5).map((app) => (
                    <div key={app.id} className="py-3.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          to={`/jobs/${app.jobId}`}
                          className="block text-sm font-semibold text-[#0F172A] dark:text-slate-100 hover:text-[#2563EB] truncate"
                        >
                          {app.job?.title || 'Opportunity'}
                        </Link>
                        <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 truncate">
                          {app.company?.name} · {formatRelativeTime(app.updatedAt)}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap shrink-0 ${getApplicationStatusStyle(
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

            <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E2E8F0] dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-[#2563EB]" />
                  <h2 className="text-base font-bold text-[#172554] dark:text-white">
                    Saved Jobs ({savedJobs.length})
                  </h2>
                </div>
                <Link
                  to="/student/saved"
                  className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                >
                  Manage
                </Link>
              </div>

              {loading ? (
                <div className="py-6 text-center text-xs text-[#64748B]">Loading saved jobs...</div>
              ) : savedJobs.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#64748B] dark:text-slate-400">
                  Bookmark roles while browsing to compare and apply later.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]/80 dark:divide-slate-800">
                  {savedJobs.slice(0, 4).map(
                    (item) =>
                      item.job && (
                        <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <Link
                              to={`/jobs/${item.job.id}`}
                              className="block text-sm font-semibold text-[#0F172A] dark:text-slate-100 hover:text-[#2563EB] truncate"
                            >
                              {item.job.title}
                            </Link>
                            <p className="text-xs text-[#64748B] dark:text-slate-400 truncate mt-0.5">
                              {item.job.company?.name} · {formatSalary(item.job)}
                            </p>
                          </div>
                          <Link
                            to={`/jobs/${item.job.id}`}
                            className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline shrink-0"
                          >
                            Apply
                          </Link>
                        </div>
                      )
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#172554] dark:text-white">
                    Recommended for Your Skills
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Ranked by overlap with your student profile skills.
                  </p>
                </div>
                <Link
                  to="/jobs"
                  className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                >
                  All opportunities
                </Link>
              </div>

              {loading ? (
                <div className="h-44 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900" />
              ) : recommended.length === 0 ? (
                <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-xs text-[#64748B]">
                  Add skills in My Profile to receive personalized recommendations.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {recommended.slice(0, 3).map((job) => (
                    <JobCard key={job.id} job={job} onToggleSave={handleToggleSave} />
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E2E8F0] dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#2563EB]" />
                  <h2 className="text-base font-bold text-[#172554] dark:text-white">
                    Recent Activities
                  </h2>
                </div>
                <Link
                  to="/analytics"
                  className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                >
                  Full analytics
                </Link>
              </div>

              {!analytics?.recentActivities?.length ? (
                <p className="py-6 text-center text-xs text-[#64748B] dark:text-slate-400">
                  Your application milestones and profile activity will appear here.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]/80 dark:divide-slate-800">
                  {analytics.recentActivities.slice(0, 5).map((act) => (
                    <div key={act.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-100 truncate">
                          {act.title}
                        </p>
                        <p className="text-xs text-[#64748B] dark:text-slate-400 truncate mt-0.5">
                          {act.detail}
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
      </div>
    </PortalLayout>
  );
}
