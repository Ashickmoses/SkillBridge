import { Download, Edit3, Eye, PlusCircle, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PortalLayout } from '../../components/PortalLayout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useToast } from '../../context/ToastContext.tsx';
import type { Application, ApplicationStatus, Job } from '../../types.ts';
import {
  formatDate,
  formatSalary,
  getApplicationStatusStyle,
  getModerationStatusStyle,
} from '../../utils/format.ts';

const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Rejected',
  'Selected',
];

export function ApplicantManagementPage() {
  const { apiFetch, downloadResumeFile } = useAuth();
  const { notify } = useToast();

  const [tab, setTab] = useState<'applicants' | 'jobs'>('applicants');
  const [myJobs, setMyJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [jobFilter, setJobFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [nextStatus, setNextStatus] = useState<ApplicationStatus>('Under Review');
  const [statusNote, setStatusNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [jobsRes, appsRes] = await Promise.all([
        apiFetch<{ items: Job[] }>('/api/jobs/mine'),
        apiFetch<{ items: Application[] }>('/api/applications/recruiter'),
      ]);
      setMyJobs(jobsRes.items);
      setApplications(appsRes.items);
    } catch (err) {
      notify('Load error', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [apiFetch, notify]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openInspector = (app: Application) => {
    setSelectedApp(app);
    setNextStatus(app.status);
    setStatusNote('');
  };

  const handleStatusSave = async () => {
    if (!selectedApp) return;
    setUpdatingStatus(true);
    try {
      const res = await apiFetch<{ application: Application }>(
        `/api/applications/${selectedApp.id}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: nextStatus, note: statusNote }),
        }
      );
      if (res.application) {
        setApplications((prev) =>
          prev.map((a) => (a.id === selectedApp.id ? res.application : a))
        );
        setSelectedApp(res.application);
      }
      setStatusNote('');
      notify('Candidate status updated', 'success', `Marked as ${nextStatus}.`);
    } catch (err) {
      notify('Update failed', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleToggleJobLifecycle = async (job: Job) => {
    const nextState = job.lifecycleStatus === 'active' ? 'expired' : 'active';
    try {
      const res = await apiFetch<{ job: Job }>(`/api/jobs/${job.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ lifecycleStatus: nextState }),
      });
      if (res.job) {
        setMyJobs((prev) => prev.map((j) => (j.id === job.id ? res.job : j)));
      }
      notify(`Job marked ${nextState}`, 'success');
    } catch (err) {
      notify('Unable to update job', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    try {
      await apiFetch(`/api/jobs/${jobId}`, { method: 'DELETE' });
      setMyJobs((prev) => prev.filter((j) => j.id !== jobId));
      setApplications((prev) => prev.filter((a) => a.jobId !== jobId));
      notify('Job listing deleted', 'info');
    } catch (err) {
      notify('Delete failed', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const handleResumeDownload = async (filename: string, originalName?: string) => {
    try {
      await downloadResumeFile(filename, originalName);
    } catch (err) {
      notify('Download failed', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const filteredApps = applications.filter((a) => {
    if (jobFilter !== 'All' && a.jobId !== jobFilter) return false;
    if (statusFilter !== 'All' && a.status !== statusFilter) return false;
    return true;
  });

  return (
    <PortalLayout
      breadcrumb="Applicants & Jobs"
      title="Applicant & Listing Management"
      subtitle="Review student profiles and resumes, advance hiring stages, and maintain active postings."
      actions={
        <Link
          to="/recruiter/post-job"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 whitespace-nowrap transition-colors"
        >
          <PlusCircle className="w-4 h-4" />
          Post Opportunity
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="flex items-center gap-1 p-1 rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800 w-fit">
          <button
            type="button"
            onClick={() => setTab('applicants')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              tab === 'applicants'
                ? 'bg-white dark:bg-slate-900 text-[#172554] dark:text-white shadow-xs'
                : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            Applicants ({applications.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('jobs')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              tab === 'jobs'
                ? 'bg-white dark:bg-slate-900 text-[#172554] dark:text-white shadow-xs'
                : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            Manage Job Posts ({myJobs.length})
          </button>
        </div>

        {tab === 'applicants' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <select
                aria-label="Filter applicants by job"
                value={jobFilter}
                onChange={(e) => setJobFilter(e.target.value)}
                className="px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB]"
              >
                <option value="All">All Posted Jobs</option>
                {myJobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter applicants by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB]"
              >
                <option value="All">All Stages</option>
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              {loading ? (
                <p className="p-8 text-center text-xs text-[#64748B]">Loading applicants...</p>
              ) : filteredApps.length === 0 ? (
                <p className="p-10 text-center text-sm text-[#64748B] dark:text-slate-400">
                  No applicants match the current filter.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/50 text-[11px] font-semibold text-[#64748B] dark:text-slate-400">
                        <th className="py-3 px-4">Candidate</th>
                        <th className="py-3 px-4">Applied Role</th>
                        <th className="py-3 px-4">Skills</th>
                        <th className="py-3 px-4">Applied On</th>
                        <th className="py-3 px-4">Stage</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {filteredApps.map((app) => (
                        <tr key={app.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                              {app.student?.name}
                            </p>
                            <p className="text-[11px] text-slate-500">{app.student?.email}</p>
                          </td>
                          <td className="py-3.5 px-4 font-medium text-slate-800 dark:text-slate-200">
                            {app.job?.title}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 max-w-xs truncate">
                            {app.studentProfile?.skills?.slice(0, 4).join(' · ') || '—'}
                          </td>
                          <td className="py-3.5 px-4 tabular-nums text-slate-500">
                            {formatDate(app.createdAt)}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${getApplicationStatusStyle(
                                app.status
                              )}`}
                            >
                              {app.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                            {app.resumeSnapshot && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleResumeDownload(
                                    app.resumeSnapshot!.filename,
                                    app.resumeSnapshot!.originalName
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
                              >
                                <Download className="w-3.5 h-3.5" />
                                Resume
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openInspector(app)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white font-medium hover:bg-[#1E3A8A] dark:hover:bg-blue-500 transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Review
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
        ) : (
          <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            {myJobs.length === 0 ? (
              <p className="p-10 text-center text-sm text-[#64748B]">No job postings yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/50 text-[11px] font-semibold text-[#64748B] dark:text-slate-400">
                      <th className="py-3 px-4">Role &amp; Compensation</th>
                      <th className="py-3 px-4">Admin Approval</th>
                      <th className="py-3 px-4">Lifecycle</th>
                      <th className="py-3 px-4 text-right">Applicants</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {myJobs.map((job) => (
                      <tr key={job.id}>
                        <td className="py-3.5 px-4">
                          <Link
                            to={`/jobs/${job.id}`}
                            className="font-semibold text-slate-900 dark:text-slate-100 hover:underline"
                          >
                            {job.title}
                          </Link>
                          <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                            {job.jobType} · {job.workMode} · {formatSalary(job)}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[11px] font-medium capitalize ${getModerationStatusStyle(
                              job.moderationStatus
                            )}`}
                          >
                            {job.moderationStatus}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 capitalize font-medium">
                          {job.lifecycleStatus}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold">
                          {job.applicantCount ?? 0}
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleToggleJobLifecycle(job)}
                            className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            {job.lifecycleStatus === 'active' ? 'Mark Expired' : 'Reactivate'}
                          </button>
                          <Link
                            to={`/recruiter/jobs/${job.id}/edit`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDeleteJob(job.id)}
                            aria-label="Delete job listing"
                            className="p-1.5 rounded-md border border-rose-200 dark:border-rose-900 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50">
          <div className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0] dark:border-slate-800">
              <div>
                <h2 className="text-xl font-semibold text-[#172554] dark:text-white">
                  {selectedApp.student?.name}
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                  {selectedApp.studentProfile?.headline || selectedApp.student?.email} · Applying for{' '}
                  <span className="font-semibold text-[#0F172A] dark:text-slate-200">
                    {selectedApp.job?.title}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-md text-[#64748B] hover:text-[#0F172A] dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {selectedApp.coverNote && (
                <div>
                  <p className="font-semibold text-[#0F172A] dark:text-slate-100">Cover Note</p>
                  <p className="mt-1 text-[#64748B] dark:text-slate-300 leading-relaxed">
                    {selectedApp.coverNote}
                  </p>
                </div>
              )}

              <div>
                <p className="font-semibold text-[#0F172A] dark:text-slate-100">Skills</p>
                <p className="mt-1 text-[#64748B] dark:text-slate-300">
                  {selectedApp.studentProfile?.skills?.length
                    ? selectedApp.studentProfile.skills.join(' · ')
                    : 'Not listed'}
                </p>
              </div>

              {selectedApp.studentProfile?.education?.length ? (
                <div>
                  <p className="font-semibold text-[#0F172A] dark:text-slate-100">Education</p>
                  {selectedApp.studentProfile.education.map((edu) => (
                    <p key={edu.id} className="mt-1 text-[#64748B] dark:text-slate-300">
                      {edu.degree} {edu.fieldOfStudy} — {edu.institution} ({edu.startYear}–
                      {edu.endYear}) {edu.gpa ? `· GPA ${edu.gpa}` : ''}
                    </p>
                  ))}
                </div>
              ) : null}

              {selectedApp.resumeSnapshot && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleResumeDownload(
                        selectedApp.resumeSnapshot!.filename,
                        selectedApp.resumeSnapshot!.originalName
                      )
                    }
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 font-semibold hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download Resume ({selectedApp.resumeSnapshot.originalName})
                  </button>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800 space-y-3">
              <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-100">
                Update Application Status
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as ApplicationStatus)}
                  className="px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB]"
                >
                  {APPLICATION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Optional note for candidate timeline..."
                  className="px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  className="px-4 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={handleStatusSave}
                  className="px-4 py-2 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 disabled:opacity-60 transition-colors"
                >
                  {updatingStatus ? 'Updating...' : 'Save Status Update'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
