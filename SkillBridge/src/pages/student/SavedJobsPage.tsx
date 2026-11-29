import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { JobCard } from '../../components/JobCard.tsx';
import { PortalLayout } from '../../components/PortalLayout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useToast } from '../../context/ToastContext.tsx';
import type { SavedJob } from '../../types.ts';

export function SavedJobsPage() {
  const { apiFetch } = useAuth();
  const { notify } = useToast();
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSaved = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ items: SavedJob[] }>('/api/saved-jobs');
      setSavedJobs(data.items);
    } catch (err) {
      notify('Unable to load saved jobs', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [apiFetch, notify]);

  useEffect(() => {
    loadSaved();
  }, [loadSaved]);

  const handleToggleSave = async (jobId: string) => {
    try {
      await apiFetch(`/api/saved-jobs/${jobId}`, { method: 'DELETE' });
      setSavedJobs((prev) => prev.filter((s) => s.jobId !== jobId));
      notify('Removed from saved jobs', 'info');
    } catch (err) {
      notify('Action failed', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  return (
    <PortalLayout
      breadcrumb="Saved Jobs"
      title="Bookmarked Opportunities"
      subtitle="Compare saved roles and apply when your profile and resume are ready."
    >
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-48 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900"
            />
          ))}
        </div>
      ) : savedJobs.length === 0 ? (
        <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <p className="text-lg font-semibold text-[#172554] dark:text-white">No saved jobs yet</p>
          <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
            Bookmark interesting roles while browsing to keep them organized here.
          </p>
          <Link
            to="/jobs"
            className="mt-4 inline-block px-4 py-2 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 transition-colors"
          >
            Explore Opportunities
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {savedJobs.map(
            (item) =>
              item.job && (
                <JobCard key={item.id} job={item.job} onToggleSave={handleToggleSave} />
              )
          )}
        </div>
      )}
    </PortalLayout>
  );
}
