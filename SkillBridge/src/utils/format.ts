import type { ApplicationStatus, Job, ModerationStatus } from '../types.ts';

export function formatSalary(job: Pick<Job, 'salaryMin' | 'salaryMax' | 'currency' | 'salaryPeriod'>): string {
  const { salaryMin, salaryMax, currency, salaryPeriod } = job;
  if (currency === 'INR') {
    if (salaryPeriod === 'year') {
      const minL = (salaryMin / 100000).toFixed(1).replace(/\.0$/, '');
      const maxL = (salaryMax / 100000).toFixed(1).replace(/\.0$/, '');
      return minL === maxL ? `₹${minL} LPA` : `₹${minL}–${maxL} LPA`;
    }
    const fmt = new Intl.NumberFormat('en-IN');
    return salaryMin === salaryMax
      ? `₹${fmt.format(salaryMin)}/mo`
      : `₹${fmt.format(salaryMin)}–${fmt.format(salaryMax)}/mo`;
  }
  const fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 });
  const suffix = salaryPeriod === 'month' ? '/mo' : '/yr';
  return salaryMin === salaryMax
    ? `${fmt.format(salaryMin)}${suffix}`
    : `${fmt.format(salaryMin)}–${fmt.format(salaryMax)}${suffix}`;
}

export function formatDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getApplicationStatusStyle(status: ApplicationStatus): string {
  switch (status) {
    case 'Selected':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
    case 'Shortlisted':
      return 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800';
    case 'Under Review':
      return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
    case 'Rejected':
      return 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  }
}

export function getModerationStatusStyle(status: ModerationStatus): string {
  switch (status) {
    case 'approved':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
    case 'pending':
      return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
    case 'rejected':
      return 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800';
  }
}

export function dashboardPathForRole(role?: string): string {
  if (role === 'recruiter') return '/recruiter/dashboard';
  if (role === 'admin' || role === 'super_admin') return '/admin/dashboard';
  return '/student/dashboard';
}
