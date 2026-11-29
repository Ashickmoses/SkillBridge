import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ExternalLink,
  FileText,
  Send,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PortalLayout } from '../components/PortalLayout.tsx';
import { PublicFooter } from '../components/PublicFooter.tsx';
import { PublicHeader } from '../components/PublicHeader.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import type { Job } from '../types.ts';
import { formatDate, formatSalary } from '../utils/format.ts';

export function JobDetailsPage() {
  const { id } = useParams();
  const { user, studentProfile, apiFetch } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [coverNote, setCoverNote] = useState('');
  const [applying, setApplying] = useState(false);
  const [showApplyForm, setShowApplyForm] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiFetch<{ job: Job }>(`/api/jobs/${id}`)
      .then((res) => setJob(res.job))
      .catch(() => setJob(null))
      .finally(() => setLoading(false));
  }, [id, apiFetch]);

  const handleToggleSave = async () => {
    if (!job) return;
    if (!user || user.role !== 'student') {
      navigate('/login');
      return;
    }
    try {
      const res = await apiFetch<{ saved: boolean }>(`/api/saved-jobs/${job.id}`, {
        method: 'POST',
      });
      setJob({ ...job, isSaved: res.saved });
      notify(res.saved ? 'Job saved to bookmarks' : 'Removed from saved jobs', 'success');
    } catch (err) {
      notify('Unable to update bookmark', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job) return;
    setApplying(true);
    try {
      await apiFetch('/api/applications', {
        method: 'POST',
        body: JSON.stringify({ jobId: job.id, coverNote }),
      });
      setJob({ ...job, hasApplied: true, applicantCount: (job.applicantCount || 0) + 1 });
      setShowApplyForm(false);
      notify('Application submitted', 'success', 'Track status updates inside Applications.');
    } catch (err) {
      notify('Application failed', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setApplying(false);
    }
  };

  const bodyContent = loading ? (
    <div className="h-80 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900" />
  ) : !job ? (
    <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
      <h2 className="text-xl font-bold text-[#172554] dark:text-white">Opportunity not found</h2>
      <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400">
        This job posting may have been removed or is not publicly active.
      </p>
      <Link
        to="/jobs"
        className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Jobs
      </Link>
    </div>
  ) : (
    <div className="space-y-6">
      <Link
        to={job.jobType === 'Internship' ? '/internships' : '/jobs'}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to {job.jobType === 'Internship' ? 'Internships' : 'All Jobs'}
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[#E2E8F0] dark:border-slate-800">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-md bg-[#172554] dark:bg-slate-800 text-white font-bold text-sm flex items-center justify-center shrink-0">
                {job.company?.logoInitials || 'SB'}
              </div>
              <div>
                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                  {job.company?.name} · {job.category}
                  {job.isSample ? ' · Sample Listing' : ''}
                </p>
                <h2 className="mt-1 text-2xl font-bold text-[#172554] dark:text-white">
                  {job.title}
                </h2>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B] dark:text-slate-300 tabular-nums">
                  <span>{job.jobType}</span>
                  <span aria-hidden="true">·</span>
                  <span>{job.workMode}</span>
                  <span aria-hidden="true">·</span>
                  <span>{job.location}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#0F172A] dark:text-white">
                    {formatSalary(job)}
                  </span>
                </div>
              </div>
            </div>

            {user?.role === 'student' && (
              <button
                type="button"
                onClick={handleToggleSave}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border text-xs font-semibold shrink-0 transition-colors ${
                  job.isSaved
                    ? 'bg-blue-50 border-blue-200 text-[#2563EB] dark:bg-blue-950/50 dark:border-blue-800 dark:text-blue-300'
                    : 'border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${job.isSaved ? 'fill-current' : ''}`} />
                {job.isSaved ? 'Saved' : 'Save Job'}
              </button>
            )}
          </div>

          <div>
            <h3 className="text-base font-bold text-[#172554] dark:text-white">
              Role Overview
            </h3>
            <p className="mt-2 text-sm text-[#64748B] dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {job.description}
            </p>
          </div>

          {job.responsibilities.length > 0 && (
            <div>
              <h3 className="text-base font-bold text-[#172554] dark:text-white">
                Key Responsibilities
              </h3>
              <ul className="mt-2.5 space-y-2 text-sm text-[#64748B] dark:text-slate-300 list-disc pl-5">
                {job.responsibilities.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {job.requirements.length > 0 && (
            <div>
              <h3 className="text-base font-bold text-[#172554] dark:text-white">
                Requirements &amp; Qualifications
              </h3>
              <ul className="mt-2.5 space-y-2 text-sm text-[#64748B] dark:text-slate-300 list-disc pl-5">
                {job.requirements.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {job.skills.length > 0 && (
            <div>
              <h3 className="text-base font-bold text-[#172554] dark:text-white">
                Technical &amp; Core Skills
              </h3>
              <p className="mt-2 text-sm text-[#0F172A] dark:text-slate-300">
                {job.skills.join(' · ')}
              </p>
              {typeof job.skillMatchScore === 'number' && (
                <p className="mt-2 text-xs font-medium text-[#2563EB] dark:text-blue-400">
                  Your profile matches {job.skillMatchScore}% of listed skills
                  {job.matchedSkills && job.matchedSkills.length > 0
                    ? ` (${job.matchedSkills.join(', ')})`
                    : ''}
                  .
                </p>
              )}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h3 className="text-base font-bold text-[#172554] dark:text-white">
              Application Summary
            </h3>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#64748B] dark:text-slate-400">Experience Level</dt>
                <dd className="font-medium text-[#0F172A] dark:text-slate-100">
                  {job.experienceLevel}
                </dd>
              </div>
              {job.duration && (
                <div className="flex justify-between">
                  <dt className="text-[#64748B] dark:text-slate-400">Duration</dt>
                  <dd className="font-medium text-[#0F172A] dark:text-slate-100">{job.duration}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-[#64748B] dark:text-slate-400">Application Deadline</dt>
                <dd className="font-medium tabular-nums text-[#0F172A] dark:text-slate-100">
                  {formatDate(job.deadline)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748B] dark:text-slate-400">Total Applicants</dt>
                <dd className="font-mono font-medium tabular-nums text-[#0F172A] dark:text-slate-100">
                  {job.applicantCount ?? 0}
                </dd>
              </div>
            </dl>

            {user?.role === 'student' ? (
              job.hasApplied ? (
                <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    You have already applied to this role
                  </div>
                  <Link
                    to="/student/applications"
                    className="block w-full text-center py-2.5 px-4 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
                  >
                    Track Application Status
                  </Link>
                </div>
              ) : job.lifecycleStatus !== 'active' ? (
                <p className="text-xs font-medium text-amber-700 dark:text-amber-400 pt-2">
                  This posting is closed and no longer accepting new applications.
                </p>
              ) : !showApplyForm ? (
                <button
                  type="button"
                  onClick={() => setShowApplyForm(true)}
                  className="w-full py-2.5 px-4 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-sm font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 transition-colors"
                >
                  Apply Now
                </button>
              ) : (
                <form
                  onSubmit={handleApply}
                  className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 space-y-3"
                >
                  <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-slate-300">
                    <FileText className="w-4 h-4 text-[#2563EB] shrink-0" />
                    <span className="truncate">
                      {studentProfile?.resume
                        ? `Attaching: ${studentProfile.resume.originalName}`
                        : 'No resume uploaded yet (optional, recommended)'}
                    </span>
                  </div>
                  {!studentProfile?.resume && (
                    <Link
                      to="/student/resume"
                      className="block text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                    >
                      Upload resume before applying
                    </Link>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-300 mb-1">
                      Short Cover Note
                    </label>
                    <textarea
                      rows={4}
                      value={coverNote}
                      onChange={(e) => setCoverNote(e.target.value)}
                      placeholder="Highlight relevant coursework, projects, or internship experience..."
                      className="w-full px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={applying}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 disabled:opacity-60"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {applying ? 'Submitting...' : 'Submit Application'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowApplyForm(false)}
                      className="px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )
            ) : !user ? (
              <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 space-y-2">
                <Link
                  to="/login"
                  className="block w-full text-center py-2.5 px-4 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500"
                >
                  Sign In as Student to Apply
                </Link>
              </div>
            ) : (
              <p className="text-xs text-[#64748B] dark:text-slate-400 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                Signed in as {user.role}. Switch to a student account to submit applications.
              </p>
            )}
          </div>

          {job.company && (
            <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#172554] dark:text-white">
                  About {job.company.name}
                </h3>
                {job.company.verified && (
                  <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    Verified
                  </span>
                )}
              </div>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                {job.company.industry} · {job.company.size} · {job.company.headquarters}
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-300 leading-relaxed">
                {job.company.description}
              </p>
              {job.company.website && (
                <a
                  href={job.company.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                >
                  Company Website
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (user) {
    return (
      <PortalLayout breadcrumb="Opportunity Details" title={job?.title || 'Job Details'}>
        {bodyContent}
      </PortalLayout>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100">
      <PublicHeader />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {bodyContent}
      </main>
      <PublicFooter />
    </div>
  );
}
