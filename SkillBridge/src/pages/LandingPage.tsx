import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  FileCheck2,
  Handshake,
  MapPin,
  Quote,
  RefreshCw,
  Search,
  UserPlus,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CompanyLogo } from '../components/CompanyLogo.tsx';
import { PublicFooter } from '../components/PublicFooter.tsx';
import { PublicHeader } from '../components/PublicHeader.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import type { PublicOverviewData } from '../types.ts';
import { dashboardPathForRole, formatSalary } from '../utils/format.ts';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Create Your Profile',
    description:
      'Build a structured academic and technical profile, list verified skills, and upload your PDF or DOCX resume.',
    icon: UserPlus,
  },
  {
    step: '02',
    title: 'Discover Jobs & Internships',
    description:
      'Search moderated full-time roles and internships filtered by compensation, work mode, and skill alignment.',
    icon: Search,
  },
  {
    step: '03',
    title: 'Apply and Track Applications',
    description:
      'Submit applications in one click and monitor every stage from submission to shortlisting in real time.',
    icon: FileCheck2,
  },
  {
    step: '04',
    title: 'Connect With Recruiters and Get Hired',
    description:
      'Respond directly to verified hiring teams, complete evaluations, and receive formal selection updates.',
    icon: Handshake,
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [jobTypeFilter, setJobTypeFilter] = useState('All');
  const [previewTab, setPreviewTab] = useState<'candidate' | 'recruiter'>('candidate');

  const [overview, setOverview] = useState<PublicOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/public/overview');
      if (!res.ok) {
        throw new Error('Unable to load live platform data.');
      }
      const data = (await res.json()) as PublicOverviewData;
      setOverview(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to SkillBridge API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchOverview();
  }, [fetchOverview]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) {
      params.set('q', searchQuery.trim());
    }
    if (jobTypeFilter !== 'All') {
      params.set('jobType', jobTypeFilter);
    }
    const qs = params.toString();
    navigate(qs ? `/jobs?${qs}` : '/jobs');
  };

  const stats = overview?.stats;
  const partners = overview?.partners ?? [];
  const placements = overview?.placements;
  const featuredJobs = overview?.featuredJobs ?? [];

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100">
      <PublicHeader />

      <main className="flex-1">
        <section className="bg-white dark:bg-slate-950 border-b border-[#E2E8F0] dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                  SkillBridge Career &amp; Campus Recruiting Platform
                </p>

                <h1 className="mt-3 text-[2.25rem] sm:text-5xl font-bold tracking-tight text-[#172554] dark:text-white leading-[1.12] [text-wrap:balance]">
                  Your Career Journey Starts Here.
                </h1>

                <p className="mt-4 text-base sm:text-lg text-[#64748B] dark:text-slate-300 leading-relaxed max-w-xl">
                  Discover opportunities, connect with recruiters, and take the next step towards
                  your dream career.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    to="/jobs"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-sm font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 transition-colors whitespace-nowrap"
                  >
                    <span>Explore Opportunities</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to={user ? dashboardPathForRole(user.role) : '/register'}
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-[#172554] dark:text-white hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    {user ? 'Open Workspace' : 'Get Started'}
                  </Link>
                </div>

                <form
                  onSubmit={handleHeroSearch}
                  className="mt-8 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-2 flex flex-col sm:flex-row gap-2"
                >
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      aria-label="Search roles, skills, or companies"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Job title, skill, or company..."
                      className="w-full pl-9 pr-3 py-2 rounded-md bg-white dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <select
                    aria-label="Filter by job type"
                    value={jobTypeFilter}
                    onChange={(e) => setJobTypeFilter(e.target.value)}
                    className="px-3 py-2 rounded-md bg-white dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 text-sm text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="All">All Types</option>
                    <option value="Full-time">Full-time</option>
                    <option value="Internship">Internship</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Contract">Contract</option>
                  </select>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-md bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    Search
                  </button>
                </form>
              </div>

              <div className="lg:col-span-6 flex flex-col">
                <div className="flex-1 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 overflow-hidden flex flex-col">
                  <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-[#172554] dark:text-blue-400" />
                      <span className="text-xs font-semibold text-[#172554] dark:text-white">
                        SkillBridge Portal Preview
                      </span>
                    </div>

                    <div className="flex items-center gap-1 p-0.5 rounded-md bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setPreviewTab('candidate')}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                          previewTab === 'candidate'
                            ? 'bg-white dark:bg-slate-800 text-[#172554] dark:text-white shadow-xs'
                            : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                        }`}
                      >
                        Candidate View
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewTab('recruiter')}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                          previewTab === 'recruiter'
                            ? 'bg-white dark:bg-slate-800 text-[#172554] dark:text-white shadow-xs'
                            : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                        }`}
                      >
                        Recruiter Console
                      </button>
                    </div>
                  </div>

                  {previewTab === 'candidate' ? (
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between text-xs mb-2.5">
                          <span className="font-semibold text-[#0F172A] dark:text-slate-200">
                            Recent Openings in Database
                          </span>
                          <Link
                            to="/jobs"
                            className="font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                          >
                            View all
                          </Link>
                        </div>

                        {loading ? (
                          <div className="space-y-2.5">
                            {[1, 2, 3].map((n) => (
                              <div
                                key={n}
                                className="h-14 rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950"
                              />
                            ))}
                          </div>
                        ) : loadError ? (
                          <div className="rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950 p-4 text-xs text-[#64748B]">
                            Unable to load live job preview.
                          </div>
                        ) : featuredJobs.length === 0 ? (
                          <div className="rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950 p-6 text-center text-xs text-[#64748B]">
                            No active approved openings published yet.
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {featuredJobs.slice(0, 3).map((job) => (
                              <Link
                                key={job.id}
                                to={`/jobs/${job.id}`}
                                className="flex items-center justify-between gap-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950 px-3.5 py-2.5 hover:border-[#2563EB]/50 transition-colors"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <CompanyLogo
                                    name={job.company?.name}
                                    logoInitials={job.company?.logoInitials || 'SB'}
                                    logoUrl={job.company?.logoUrl}
                                    size="sm"
                                  />
                                  <div className="min-w-0">
                                    <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-100 truncate">
                                      {job.title}
                                    </p>
                                    <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                                      {job.company?.name} · {job.jobType} · {job.location}
                                    </p>
                                  </div>
                                </div>
                                <span className="font-mono text-[11px] font-semibold text-[#172554] dark:text-blue-400 tabular-nums shrink-0">
                                  {formatSalary(job)}
                                </span>
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950 p-3.5">
                        <p className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400 mb-2">
                          Tracked Application Stages
                        </p>
                        <div className="grid grid-cols-4 gap-1.5 text-center text-[11px] font-medium">
                          <div className="py-1.5 px-1 rounded bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 text-[#0F172A] dark:text-slate-200 truncate">
                            Applied
                          </div>
                          <div className="py-1.5 px-1 rounded bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 text-[#0F172A] dark:text-slate-200 truncate">
                            Under Review
                          </div>
                          <div className="py-1.5 px-1 rounded bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-[#2563EB] dark:text-blue-300 font-semibold truncate">
                            Shortlisted
                          </div>
                          <div className="py-1.5 px-1 rounded bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-semibold truncate">
                            Selected
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="grid grid-cols-3 gap-2.5">
                        <div className="rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950 p-3">
                          <p className="text-[11px] text-[#64748B] dark:text-slate-400">Open Roles</p>
                          <p className="mt-1 font-mono text-lg font-bold text-[#172554] dark:text-white tabular-nums">
                            {stats ? stats.availableJobs : '—'}
                          </p>
                        </div>
                        <div className="rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950 p-3">
                          <p className="text-[11px] text-[#64748B] dark:text-slate-400">Recruiters</p>
                          <p className="mt-1 font-mono text-lg font-bold text-[#172554] dark:text-white tabular-nums">
                            {stats ? stats.activeRecruiters : '—'}
                          </p>
                        </div>
                        <div className="rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950 p-3">
                          <p className="text-[11px] text-[#64748B] dark:text-slate-400">Placed</p>
                          <p className="mt-1 font-mono text-lg font-bold text-[#172554] dark:text-white tabular-nums">
                            {stats ? stats.placedStudents : '—'}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden">
                        <div className="px-3.5 py-2 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between text-[11px] font-semibold text-[#64748B]">
                          <span>Active Listings</span>
                          <span>Applicants</span>
                        </div>
                        <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                          {featuredJobs.slice(0, 3).map((job) => (
                            <div
                              key={job.id}
                              className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-[#0F172A] dark:text-slate-100 truncate">
                                  {job.title}
                                </p>
                                <p className="text-[11px] text-[#64748B] truncate">
                                  {job.company?.name} · {job.workMode}
                                </p>
                              </div>
                              <span className="font-mono text-xs font-semibold text-[#172554] dark:text-blue-400 tabular-nums shrink-0">
                                {job.applicantCount ?? 0}
                              </span>
                            </div>
                          ))}
                          {!loading && featuredJobs.length === 0 && (
                            <p className="px-3.5 py-6 text-center text-xs text-[#64748B]">
                              No postings available yet.
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-[#64748B] dark:text-slate-400">
                          Verified company workflow with admin moderation
                        </span>
                        <Link
                          to="/register?role=recruiter"
                          className="font-semibold text-[#2563EB] dark:text-blue-400 hover:underline shrink-0"
                        >
                          Recruiter sign up
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#F8FAFC] dark:bg-slate-900/40 border-b border-[#E2E8F0] dark:border-slate-800 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                How SkillBridge Works
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#172554] dark:text-white">
                From profile setup to verified placement in four steps
              </h2>
              <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400">
                A clear, end-to-end recruiting workflow designed for students and hiring teams.
              </p>
            </div>

            <div className="relative mt-10">
              <div
                aria-hidden="true"
                className="hidden lg:block absolute top-10 left-[12%] right-[12%] h-px bg-[#CBD5E1] dark:bg-slate-700"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
                {WORKFLOW_STEPS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <div className="w-10 h-10 rounded-md bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#172554] dark:text-blue-400 flex items-center justify-center">
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="font-mono text-xs font-semibold text-[#2563EB] dark:text-blue-400 tabular-nums">
                            {item.step}
                          </span>
                        </div>
                        <h3 className="mt-5 text-base font-bold text-[#172554] dark:text-white">
                          {item.title}
                        </h3>
                        <p className="mt-2 text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white dark:bg-slate-950 border-b border-[#E2E8F0] dark:border-slate-800 py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                  Platform Statistics
                </p>
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#172554] dark:text-white">
                  Live portal metrics
                </h2>
              </div>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Computed directly from registered users, jobs, and placement records.
              </p>
            </div>

            {loading ? (
              <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-28 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900"
                  />
                ))}
              </div>
            ) : loadError ? (
              <div className="mt-7 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 text-sm text-[#0F172A] dark:text-slate-200">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{loadError}</span>
                </div>
                <button
                  type="button"
                  onClick={fetchOverview}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-[#172554] dark:text-white hover:bg-[#F8FAFC] shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </button>
              </div>
            ) : (
              <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-5">
                  <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                    Total Registered Students
                  </p>
                  <p className="mt-2 font-mono text-3xl font-bold text-[#172554] dark:text-white tabular-nums">
                    {stats?.totalStudents ?? 0}
                  </p>
                  <p className="mt-1.5 text-xs text-[#64748B] dark:text-slate-400">
                    {stats?.totalStudents
                      ? 'Active student accounts'
                      : 'No student registrations yet'}
                  </p>
                </div>

                <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-5">
                  <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                    Active Recruiters
                  </p>
                  <p className="mt-2 font-mono text-3xl font-bold text-[#172554] dark:text-white tabular-nums">
                    {stats?.activeRecruiters ?? 0}
                  </p>
                  <p className="mt-1.5 text-xs text-[#64748B] dark:text-slate-400">
                    {stats?.activeRecruiters
                      ? 'Registered employer accounts'
                      : 'Awaiting employer sign-ups'}
                  </p>
                </div>

                <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-5">
                  <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                    Available Job Opportunities
                  </p>
                  <p className="mt-2 font-mono text-3xl font-bold text-[#172554] dark:text-white tabular-nums">
                    {stats?.availableJobs ?? 0}
                  </p>
                  <p className="mt-1.5 text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
                    {stats?.availableJobs
                      ? stats.sampleJobs > 0
                        ? `${stats.liveJobs} live · ${stats.sampleJobs} sample listings`
                        : 'Approved active openings'
                      : 'No active openings listed'}
                  </p>
                </div>

                <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-5">
                  <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                    Successfully Placed Students
                  </p>
                  <p className="mt-2 font-mono text-3xl font-bold text-[#172554] dark:text-white tabular-nums">
                    {stats?.placedStudents ?? 0}
                  </p>
                  <p className="mt-1.5 text-xs text-[#64748B] dark:text-slate-400">
                    {stats?.placedStudents
                      ? 'Verified selection offers'
                      : 'No verified placements recorded yet'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="bg-[#F8FAFC] dark:bg-slate-900/40 border-b border-[#E2E8F0] dark:border-slate-800 py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                  Hiring Partners
                </p>
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#172554] dark:text-white">
                  Companies Connected With SkillBridge
                </h2>
                <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
                  Verified recruiter organizations approved to hire students and graduates on the
                  platform.
                </p>
              </div>
              <Link
                to="/register?role=recruiter"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                Partner as a recruiter
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {loading ? (
              <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-32 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900"
                  />
                ))}
              </div>
            ) : loadError ? (
              <div className="mt-7 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-sm text-[#64748B]">
                Unable to verify connected companies at this moment.
              </div>
            ) : partners.length === 0 ? (
              <div className="mt-7 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-start gap-4 max-w-2xl">
                  <div className="w-10 h-10 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-[#172554] dark:text-blue-400 flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#172554] dark:text-white">
                      Verified recruiter partnerships appear here after approval
                    </h3>
                    <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                      SkillBridge only displays companies that have registered on the platform and
                      completed administrator verification. Join as a recruiter to connect your
                      hiring team with verified campus talent.
                    </p>
                  </div>
                </div>
                <Link
                  to="/register?role=recruiter"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
                >
                  Join SkillBridge as a Recruiter
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {partners.map((partner) => (
                  <div
                    key={partner.id}
                    className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5">
                      <CompanyLogo
                        name={partner.name}
                        logoInitials={partner.logoInitials}
                        logoUrl={partner.logoUrl}
                        size="lg"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-sm font-bold text-[#0F172A] dark:text-white truncate">
                            {partner.name}
                          </h3>
                          {partner.verified && (
                            <BadgeCheck
                              aria-label="Verified recruiter partner"
                              className="w-4 h-4 text-[#2563EB] shrink-0"
                            />
                          )}
                        </div>
                        <p className="text-xs text-[#64748B] dark:text-slate-400 truncate mt-0.5">
                          {partner.industry}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-3 text-xs text-[#64748B] dark:text-slate-400">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        {partner.headquarters}
                      </span>
                      <Link
                        to={`/jobs?q=${encodeURIComponent(partner.name)}`}
                        className="font-semibold text-[#172554] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 tabular-nums"
                      >
                        {partner.activeJobCount > 0
                          ? `${partner.activeJobCount} open ${partner.activeJobCount === 1 ? 'role' : 'roles'}`
                          : 'Verified partner'}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="bg-white dark:bg-slate-950 border-b border-[#E2E8F0] dark:border-slate-800 py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                  Student Outcomes
                </p>
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#172554] dark:text-white">
                  Student Success Stories
                </h2>
                <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
                  Verified placements and candidate testimonials published only with explicit
                  student permission.
                </p>
              </div>
              <div className="rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 px-4 py-2.5 flex items-center gap-3 shrink-0">
                <CheckCircle2 className="w-4 h-4 text-[#2563EB]" />
                <div className="text-xs">
                  <span className="text-[#64748B] dark:text-slate-400">Verified Placements: </span>
                  <span className="font-mono font-bold text-[#172554] dark:text-white tabular-nums">
                    {placements?.verifiedCount ?? 0}
                  </span>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="mt-7 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-44 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900"
                  />
                ))}
              </div>
            ) : loadError ? (
              <div className="mt-7 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-6 text-sm text-[#64748B]">
                Unable to load verified placement records.
              </div>
            ) : !placements?.stories.length ? (
              <div className="mt-7 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-start gap-4 max-w-2xl">
                  <div className="w-10 h-10 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#172554] dark:text-blue-400 flex items-center justify-center shrink-0">
                    <Quote className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#172554] dark:text-white">
                      No permission-verified placement stories published yet
                    </h3>
                    <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                      Once a candidate receives a verified Selected offer on SkillBridge and opts in
                      from their student profile to share their experience, their role, company, and
                      story appear here.
                    </p>
                  </div>
                </div>
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md border border-[#172554] dark:border-slate-600 text-xs font-semibold text-[#172554] dark:text-white hover:bg-white dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Create Student Profile
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <div className="mt-7 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {placements.stories.map((story) => (
                  <article
                    key={story.id}
                    className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-6 flex flex-col justify-between gap-5"
                  >
                    <div>
                      <div className="flex items-center gap-3">
                        <CompanyLogo
                          name={story.companyName}
                          logoInitials={story.companyLogoInitials}
                          logoUrl={story.companyLogoUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#172554] dark:text-white truncate">
                            {story.jobTitle}
                          </p>
                          <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">
                            {story.companyName}
                          </p>
                        </div>
                      </div>
                      <blockquote className="mt-4 text-sm text-[#0F172A] dark:text-slate-200 leading-relaxed">
                        &ldquo;{story.quote}&rdquo;
                      </blockquote>
                    </div>

                    <div className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-md bg-[#172554] dark:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                        {story.studentName
                          .split(' ')
                          .map((p) => p[0])
                          .slice(0, 2)
                          .join('')
                          .toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0F172A] dark:text-white truncate">
                          {story.studentName}
                        </p>
                        <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                          {story.studentHeadline} · {story.location}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="bg-[#F8FAFC] dark:bg-slate-900/40 border-b border-[#E2E8F0] dark:border-slate-800 py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                  Featured Opportunities
                </p>
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#172554] dark:text-white">
                  Recent jobs and internships
                </h2>
                <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
                  Live approved roles pulled directly from the SkillBridge jobs directory.
                </p>
              </div>
              <Link
                to="/jobs"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                Browse all opportunities
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {loading ? (
              <div className="mt-7 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-52 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900"
                  />
                ))}
              </div>
            ) : loadError ? (
              <div className="mt-7 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
                <p className="text-sm text-[#64748B] dark:text-slate-400">{loadError}</p>
                <button
                  type="button"
                  onClick={fetchOverview}
                  className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reload Opportunities
                </button>
              </div>
            ) : featuredJobs.length === 0 ? (
              <div className="mt-7 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
                <p className="text-base font-semibold text-[#172554] dark:text-white">
                  No active jobs or internships available right now
                </p>
                <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
                  Recruiters can register to publish moderated roles for students.
                </p>
              </div>
            ) : (
              <div className="mt-7 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {featuredJobs.map((job) => (
                  <article
                    key={job.id}
                    className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    <div>
                      <div className="flex items-start gap-3">
                        <CompanyLogo
                          name={job.company?.name}
                          logoInitials={job.company?.logoInitials || 'SB'}
                          logoUrl={job.company?.logoUrl}
                          size="md"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 truncate">
                            {job.company?.name || 'Partner Company'}
                            {job.isSample ? ' · Sample Listing' : ''}
                          </p>
                          <Link
                            to={`/jobs/${job.id}`}
                            className="block text-base font-bold text-[#172554] dark:text-white hover:text-[#2563EB] dark:hover:text-blue-400 transition-colors truncate"
                          >
                            {job.title}
                          </Link>
                        </div>
                      </div>

                      <div className="mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B] dark:text-slate-400">
                        <span className="font-medium text-[#0F172A] dark:text-slate-200">
                          {job.jobType}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{job.workMode}</span>
                        <span aria-hidden="true">·</span>
                        <span>{job.location}</span>
                      </div>

                      <p className="mt-2.5 text-sm font-mono font-semibold text-[#172554] dark:text-blue-400 tabular-nums">
                        {formatSalary(job)}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-3">
                      <span className="text-xs text-[#64748B] dark:text-slate-400 truncate">
                        {job.category}
                      </span>
                      <Link
                        to={`/jobs/${job.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
                      >
                        Apply
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="bg-white dark:bg-slate-950 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-8 sm:p-10">
              <div className="max-w-2xl">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#172554] dark:text-white [text-wrap:balance]">
                  Take the Next Step in Your Career.
                </h2>
                <p className="mt-2 text-sm sm:text-base text-[#64748B] dark:text-slate-300">
                  Whether you are launching your career or building an early-career engineering and
                  operations pipeline, choose the workspace built for your role.
                </p>
              </div>

              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950 p-6 flex flex-col justify-between gap-5">
                  <div>
                    <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                      For Students &amp; Graduates
                    </p>
                    <h3 className="mt-1.5 text-lg font-bold text-[#172554] dark:text-white">
                      Build your profile and apply to verified roles
                    </h3>
                    <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                      Upload your resume once, compare skill compatibility across openings, and
                      receive real-time stage updates.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 transition-colors whitespace-nowrap"
                    >
                      Create Student Account
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      to="/jobs"
                      className="px-4 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#172554] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-900 transition-colors whitespace-nowrap"
                    >
                      Explore Opportunities
                    </Link>
                  </div>
                </div>

                <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950 p-6 flex flex-col justify-between gap-5">
                  <div>
                    <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                      For Recruiters &amp; Employers
                    </p>
                    <h3 className="mt-1.5 text-lg font-bold text-[#172554] dark:text-white">
                      Hire vetted students with structured workflows
                    </h3>
                    <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                      Publish moderated listings, inspect structured candidate records and resumes,
                      and advance applicants through hiring stages.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      to="/register?role=recruiter"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap"
                    >
                      Join as a Recruiter
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      to="/login"
                      className="px-4 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#172554] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-900 transition-colors whitespace-nowrap"
                    >
                      Recruiter Sign In
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
