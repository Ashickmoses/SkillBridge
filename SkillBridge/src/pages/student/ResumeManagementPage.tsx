import { CheckCircle2, Download, FileText, Trash2, Upload } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { PortalLayout } from '../../components/PortalLayout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useToast } from '../../context/ToastContext.tsx';
import { formatBytes, formatDate } from '../../utils/format.ts';

export function ResumeManagementPage() {
  const { user, studentProfile, apiFetch, refreshMe, downloadResumeFile } = useAuth();
  const { notify } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      notify('File too large', 'error', 'Maximum allowed resume size is 5 MB.');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('resume', file);
      await apiFetch('/api/profiles/resume', {
        method: 'POST',
        body: formData,
      });
      await refreshMe();
      notify('Resume uploaded', 'success', `${file.name} is now attached to your profile.`);
    } catch (err) {
      notify('Upload failed', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDownload = async () => {
    if (!studentProfile?.resume) return;
    try {
      await downloadResumeFile(
        studentProfile.resume.filename,
        studentProfile.resume.originalName
      );
    } catch (err) {
      notify('Download failed', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await apiFetch('/api/profiles/resume', { method: 'DELETE' });
      await refreshMe();
      notify('Resume removed', 'info');
    } catch (err) {
      notify('Unable to remove resume', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setDeleting(false);
    }
  };

  const resume = studentProfile?.resume;

  return (
    <PortalLayout
      breadcrumb="Resume Manager"
      title="Resume & Document Vault"
      subtitle="Upload a verified PDF, DOC, or DOCX resume (max 5 MB) attached automatically to job applications."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h2 className="text-base font-semibold text-[#172554] dark:text-white">
              Active Resume File
            </h2>

            {resume ? (
              <div className="mt-4 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-300 shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100 truncate">
                      {resume.originalName}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums mt-0.5">
                      {formatBytes(resume.sizeBytes)} · Uploaded {formatDate(resume.uploadedAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-200 text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDelete}
                    aria-label="Remove resume"
                    className="p-2 rounded-md border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-[#64748B] dark:text-slate-400">
                No resume file is currently attached to your profile.
              </p>
            )}

            <div className="mt-6">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleFileChange}
                className="hidden"
                id="resume-upload-input"
              />
              <label
                htmlFor="resume-upload-input"
                className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#E2E8F0] dark:border-slate-700 p-8 text-center cursor-pointer hover:border-[#2563EB] dark:hover:border-blue-500 transition-colors"
              >
                <Upload className="w-7 h-7 text-[#64748B] mb-2.5" />
                <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                  {uploading ? 'Uploading resume...' : resume ? 'Replace current resume' : 'Upload your resume'}
                </p>
                <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                  Accepted formats: PDF, DOC, DOCX · Maximum size 5 MB
                </p>
              </label>
            </div>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h2 className="text-base font-semibold text-[#172554] dark:text-white">
              Submission Checklist
            </h2>
            <ul className="mt-3 space-y-2.5 text-xs text-[#64748B] dark:text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                Include GitHub or live project links verifying technical coursework.
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                Use PDF format when possible so recruiters preview typography consistently.
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                Each submitted application captures a snapshot of your active resume at apply time.
              </li>
            </ul>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="pb-3 border-b border-[#E2E8F0] dark:border-slate-800">
            <p className="text-xs font-mono text-[#64748B] dark:text-slate-400">
              Recruiter Profile Summary
            </p>
            <h3 className="mt-1 text-lg font-semibold text-[#172554] dark:text-white">
              {user?.name}
            </h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              {studentProfile?.headline || 'Student Candidate'}
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <p className="font-semibold text-[#0F172A] dark:text-slate-200">Skills</p>
              <p className="mt-1 text-[#64748B] dark:text-slate-400">
                {studentProfile?.skills?.length
                  ? studentProfile.skills.join(' · ')
                  : 'Add skills in My Profile'}
              </p>
            </div>

            <div>
              <p className="font-semibold text-[#0F172A] dark:text-slate-200">Education</p>
              {studentProfile?.education?.length ? (
                studentProfile.education.map((edu) => (
                  <p key={edu.id} className="mt-1 text-[#64748B] dark:text-slate-400">
                    {edu.degree} {edu.fieldOfStudy} — {edu.institution} ({edu.startYear}–{edu.endYear})
                  </p>
                ))
              ) : (
                <p className="mt-1 text-[#64748B]">No education entries added yet.</p>
              )}
            </div>

            <div>
              <p className="font-semibold text-[#0F172A] dark:text-slate-200">Experience</p>
              {studentProfile?.experience?.length ? (
                studentProfile.experience.map((exp) => (
                  <p key={exp.id} className="mt-1 text-[#64748B] dark:text-slate-400">
                    {exp.title} at {exp.company} ({exp.startDate} – {exp.endDate})
                  </p>
                ))
              ) : (
                <p className="mt-1 text-[#64748B]">No experience entries added yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
