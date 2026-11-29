import { ArrowLeft, Send } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PortalLayout } from '../../components/PortalLayout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useToast } from '../../context/ToastContext.tsx';
import type { Job, JobType, WorkMode } from '../../types.ts';

export function PostJobPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const { apiFetch } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Software Engineering');
  const [jobType, setJobType] = useState<JobType>('Full-time');
  const [workMode, setWorkMode] = useState<WorkMode>('Hybrid');
  const [location, setLocation] = useState('Bengaluru, India');
  const [salaryMin, setSalaryMin] = useState('800000');
  const [salaryMax, setSalaryMax] = useState('1200000');
  const [currency, setCurrency] = useState('INR');
  const [salaryPeriod, setSalaryPeriod] = useState<'year' | 'month'>('year');
  const [experienceLevel, setExperienceLevel] = useState('Fresher / 0–1 yrs');
  const [duration, setDuration] = useState('');
  const [deadline, setDeadline] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
  );
  const [description, setDescription] = useState('');
  const [responsibilitiesText, setResponsibilitiesText] = useState('');
  const [requirementsText, setRequirementsText] = useState('');
  const [skillsText, setSkillsText] = useState('TypeScript, React, Node.js');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    apiFetch<{ job: Job }>(`/api/jobs/${id}`)
      .then((res) => {
        const j = res.job;
        setTitle(j.title);
        setCategory(j.category);
        setJobType(j.jobType);
        setWorkMode(j.workMode);
        setLocation(j.location);
        setSalaryMin(String(j.salaryMin));
        setSalaryMax(String(j.salaryMax));
        setCurrency(j.currency);
        setSalaryPeriod(j.salaryPeriod);
        setExperienceLevel(j.experienceLevel);
        setDuration(j.duration || '');
        setDeadline(j.deadline);
        setDescription(j.description);
        setResponsibilitiesText(j.responsibilities.join('\n'));
        setRequirementsText(j.requirements.join('\n'));
        setSkillsText(j.skills.join(', '));
      })
      .catch((err) => {
        notify('Unable to load job', 'error', err instanceof Error ? err.message : undefined);
      });
  }, [id, apiFetch, notify]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        title,
        category,
        jobType,
        workMode,
        location,
        salaryMin: Number(salaryMin) || 0,
        salaryMax: Number(salaryMax) || 0,
        currency,
        salaryPeriod,
        experienceLevel,
        duration,
        deadline,
        description,
        responsibilities: responsibilitiesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        requirements: requirementsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        skills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };

      if (isEditing && id) {
        await apiFetch(`/api/jobs/${id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        notify('Job posting updated', 'success');
      } else {
        const res = await apiFetch<{ job: Job }>('/api/jobs', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify(
          'Opportunity published',
          'success',
          res.job.moderationStatus === 'pending'
            ? 'Submitted to Administrator moderation queue.'
            : 'Now live on the public job board.'
        );
      }
      navigate('/recruiter/applicants');
    } catch (err) {
      notify('Unable to save job', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalLayout
      breadcrumb={isEditing ? 'Edit Job' : 'Post a Job'}
      title={isEditing ? 'Edit Job Opportunity' : 'Post a New Opportunity'}
      subtitle="Specify role expectations, required skills, compensation, and application deadline."
      actions={
        <Link
          to="/recruiter/applicants"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Listings
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
        <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Opportunity Title
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Associate Software Engineer / Frontend Intern"
                className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm"
              >
                <option value="Software Engineering">Software Engineering</option>
                <option value="Backend & Cloud">Backend &amp; Cloud</option>
                <option value="Data & AI">Data &amp; AI</option>
                <option value="Product & Design">Product &amp; Design</option>
                <option value="Cybersecurity">Cybersecurity</option>
                <option value="Operations & Growth">Operations &amp; Growth</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Job Type
              </label>
              <select
                value={jobType}
                onChange={(e) => {
                  const val = e.target.value as JobType;
                  setJobType(val);
                  if (val === 'Internship') setSalaryPeriod('month');
                }}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm"
              >
                <option value="Full-time">Full-time</option>
                <option value="Internship">Internship</option>
                <option value="Part-time">Part-time</option>
                <option value="Contract">Contract</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Work Mode
              </label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm"
              >
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Location
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Bengaluru, India / Remote"
                className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Minimum Compensation ({currency} / {salaryPeriod})
              </label>
              <input
                type="number"
                required
                min={0}
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Maximum Compensation ({currency} / {salaryPeriod})
              </label>
              <input
                type="number"
                required
                min={0}
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Pay Period
              </label>
              <select
                value={salaryPeriod}
                onChange={(e) => setSalaryPeriod(e.target.value as 'year' | 'month')}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm"
              >
                <option value="year">Annual (LPA / Year)</option>
                <option value="month">Monthly Stipend / Salary</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Application Deadline
              </label>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Experience Level
              </label>
              <input
                type="text"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                placeholder="Fresher / 0–1 yrs"
                className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Duration (if internship/contract)
              </label>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="6 Months"
                className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Required Skills (comma-separated)
            </label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="TypeScript, React, Node.js, MongoDB"
              className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Role Description (minimum 20 characters)
            </label>
            <textarea
              rows={4}
              required
              minLength={20}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the engineering team, day-to-day work, and learning opportunities..."
              className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Responsibilities (one per line)
              </label>
              <textarea
                rows={4}
                value={responsibilitiesText}
                onChange={(e) => setResponsibilitiesText(e.target.value)}
                placeholder="Build responsive React views&#10;Write Express API endpoints"
                className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Requirements (one per line)
              </label>
              <textarea
                rows={4}
                value={requirementsText}
                onChange={(e) => setRequirementsText(e.target.value)}
                placeholder="Pursuing or completed B.Tech / MCA&#10;Strong JavaScript & Git fundamentals"
                className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-xs"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Link
            to="/recruiter/applicants"
            className="px-4 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 text-sm font-semibold hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-sm font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 disabled:opacity-60 transition-colors"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Saving...' : isEditing ? 'Update Listing' : 'Publish Opportunity'}
          </button>
        </div>
      </form>
    </PortalLayout>
  );
}
