import { ChevronLeft, ChevronRight, RotateCcw, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { JobCard } from '../components/JobCard.tsx';
import { PortalLayout } from '../components/PortalLayout.tsx';
import { PublicFooter } from '../components/PublicFooter.tsx';
import { PublicHeader } from '../components/PublicHeader.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import type { Job } from '../types.ts';

interface JobsListingPageProps {
  defaultJobType?: string;
}

export function JobsListingPage({ defaultJobType = 'All' }: JobsListingPageProps) {
  const { user, apiFetch } = useAuth();
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const isInternshipPage = defaultJobType === 'Internship';

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [jobType, setJobType] = useState(defaultJobType);
  const [workMode, setWorkMode] = useState('All');
  const [location, setLocation] = useState('');
  const [minSalary, setMinSalary] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [jobs, setJobs] = useState<Job[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    setJobType(defaultJobType);
    setPage(1);
  }, [defaultJobType]);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    const paramQ = searchParams.get('q');
    if (paramCat) setCategory(paramCat);
    if (paramQ !== null) setQ(paramQ);
  }, [searchParams]);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (q.trim()) qs.set('q', q.trim());
      if (category !== 'All') qs.set('category', category);
      if (jobType !== 'All') qs.set('jobType', jobType);
      if (workMode !== 'All') qs.set('workMode', workMode);
      if (location.trim()) qs.set('location', location.trim());
      if (minSalary) qs.set('minSalary', minSalary);
      qs.set('sort', sort);
      qs.set('page', String(page));
      qs.set('limit', '6');

      const data = await apiFetch<{
        items: Job[];
        total: number;
        totalPages: number;
        categories: string[];
      }>(`/api/jobs?${qs.toString()}`);

      setJobs(data.items);
      setTotal(data.total);
      setTotalPages(data.totalPages);
      setCategories(data.categories);
    } catch (err) {
      notify('Unable to load opportunities', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [q, category, jobType, workMode, location, minSalary, sort, page, apiFetch, notify]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const handleToggleSave = async (jobId: string) => {
    if (!user || user.role !== 'student') {
      notify('Student sign-in required', 'info', 'Sign in as a student to bookmark jobs.');
      return;
    }
    setSavingId(jobId);
    try {
      const res = await apiFetch<{ saved: boolean }>(`/api/saved-jobs/${jobId}`, {
        method: 'POST',
      });
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, isSaved: res.saved } : j))
      );
      notify(res.saved ? 'Job saved' : 'Removed from saved jobs', 'success');
    } catch (err) {
      notify('Action failed', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingId(null);
    }
  };

  const resetFilters = () => {
    setQ('');
    setCategory('All');
    setJobType(defaultJobType);
    setWorkMode('All');
    setLocation('');
    setMinSalary('');
    setSort('newest');
    setPage(1);
    setSearchParams({});
  };

  const content = (
    <div className="space-y-6">
      <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search title, skill, or company..."
              className="w-full pl-10 pr-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div className="md:col-span-3">
            <input
              type="text"
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                setPage(1);
              }}
              placeholder="Location (e.g. Bengaluru, Remote)"
              className="w-full px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Sort results"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              <option value="newest">Newest First</option>
              <option value="salary">Highest Pay</option>
              {user?.role === 'student' && <option value="match">Best Skill Match</option>}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-3">
            {!isInternshipPage && (
              <div className="flex items-center gap-1 p-1 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] dark:border-slate-800 dark:bg-slate-800 max-w-full overflow-x-auto">
                {['All', 'Full-time', 'Internship', 'Part-time', 'Contract'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setJobType(t);
                      setPage(1);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      jobType === t
                        ? 'bg-white dark:bg-slate-900 text-[#172554] dark:text-white shadow-xs'
                        : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center gap-1 p-1 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] dark:border-slate-800 dark:bg-slate-800 max-w-full overflow-x-auto">
              {['All', 'Remote', 'Hybrid', 'On-site'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setWorkMode(m);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    workMode === m
                      ? 'bg-white dark:bg-slate-900 text-[#172554] dark:text-white shadow-xs'
                      : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <select
              aria-label="Minimum compensation"
              value={minSalary}
              onChange={(e) => {
                setMinSalary(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-[#0F172A] dark:text-slate-100"
            >
              <option value="">Any Compensation</option>
              <option value="30000">Min ₹30,000+/mo or LPA</option>
              <option value="50000">Min ₹50,000+</option>
              <option value="1000000">Min ₹10 LPA+</option>
              <option value="1400000">Min ₹14 LPA+</option>
            </select>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
        <span>
          Showing {jobs.length} of {total} {isInternshipPage ? 'internships' : 'opportunities'}
        </span>
        <span>
          Page {page} of {totalPages}
        </span>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-48 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
            />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <p className="text-base font-semibold text-[#172554] dark:text-slate-100">
            No matching opportunities found
          </p>
          <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
            Try clearing one or more filters or broadening your search keyword.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 px-4 py-2 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onToggleSave={user?.role === 'student' ? handleToggleSave : undefined}
              saving={savingId === job.id}
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>
          <span className="px-3 text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium disabled:opacity-40"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );

  if (user) {
    return (
      <PortalLayout
        breadcrumb={isInternshipPage ? 'Internships' : 'Jobs'}
        title={isInternshipPage ? 'Campus & Summer Internships' : 'Jobs & Early-Career Openings'}
        subtitle={
          isInternshipPage
            ? 'Structured student internships with stipend details and direct mentor teams.'
            : 'Filter full-time roles, internships, and contract openings by skills, work mode, and pay.'
        }
      >
        {content}
      </PortalLayout>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100">
      <PublicHeader />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#172554] dark:text-white">
            {isInternshipPage ? 'Campus & Summer Internships' : 'Jobs & Early-Career Openings'}
          </h1>
          <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
            {isInternshipPage
              ? 'Explore verified internships curated for college students and final-year cohorts.'
              : 'Search across full-time roles, internships, and emerging engineering teams.'}
          </p>
        </div>
        {content}
      </main>
      <PublicFooter />
    </div>
  );
}
