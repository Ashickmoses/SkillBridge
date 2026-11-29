import { ArrowUpRight, Bookmark } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Job } from '../types.ts';
import { formatRelativeTime, formatSalary } from '../utils/format.ts';
import { CompanyLogo } from './CompanyLogo.tsx';

interface JobCardProps {
  job: Job;
  onToggleSave?: (jobId: string) => void;
  saving?: boolean;
}

export function JobCard({ job, onToggleSave, saving }: JobCardProps) {
  return (
    <article className="group flex flex-col justify-between rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 transition-colors duration-150 hover:border-slate-300 dark:hover:border-slate-700">
      <div>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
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
                className="block text-[15px] font-semibold text-[#0F172A] dark:text-slate-100 group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors duration-150 truncate"
              >
                {job.title}
              </Link>
            </div>
          </div>

          {onToggleSave && (
            <button
              type="button"
              disabled={saving}
              onClick={() => onToggleSave(job.id)}
              aria-label={job.isSaved ? 'Remove bookmark' : 'Save job'}
              className={`p-2 rounded-md border transition-colors duration-150 shrink-0 ${
                job.isSaved
                  ? 'bg-blue-50 border-blue-200 text-[#2563EB] dark:bg-blue-950/60 dark:border-blue-800 dark:text-blue-300'
                  : 'border-[#E2E8F0] dark:border-slate-800 text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${job.isSaved ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
          <span>{job.jobType}</span>
          <span aria-hidden="true">·</span>
          <span>{job.workMode}</span>
          <span aria-hidden="true">·</span>
          <span>{job.location}</span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-[#0F172A] dark:text-slate-200">{formatSalary(job)}</span>
        </div>

        <p className="mt-2.5 text-sm text-[#64748B] dark:text-slate-300 line-clamp-2 leading-relaxed">
          {job.description}
        </p>

        {job.skills.length > 0 && (
          <p className="mt-3 text-xs text-[#64748B] dark:text-slate-400 truncate">
            {job.skills.slice(0, 5).join(' · ')}
          </p>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-[#E2E8F0]/80 dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums flex items-center gap-2 min-w-0">
          <span>{formatRelativeTime(job.createdAt)}</span>
          {typeof job.skillMatchScore === 'number' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#2563EB] dark:text-blue-400">
                {job.skillMatchScore}% match
              </span>
            </>
          )}
          {job.hasApplied && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">Applied</span>
            </>
          )}
        </div>

        <Link
          to={`/jobs/${job.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#172554] dark:text-slate-100 hover:text-[#2563EB] dark:hover:text-blue-400 whitespace-nowrap shrink-0"
        >
          {job.hasApplied ? 'View Details' : 'Apply Now'}
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </article>
  );
}
