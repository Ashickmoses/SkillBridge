import { Check, Search, ShieldCheck, ShieldPlus, Trash2, UserCheck, UserX, X } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PortalLayout } from '../../components/PortalLayout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useToast } from '../../context/ToastContext.tsx';
import type { Application, Job, ModerationStatus, SafeUser } from '../../types.ts';
import {
  formatDate,
  getApplicationStatusStyle,
  getModerationStatusStyle,
} from '../../utils/format.ts';

interface AdminUserRow extends SafeUser {
  companyName?: string;
}

export function AdminUserManagementPage() {
  const { user: currentUser, apiFetch } = useAuth();
  const { notify } = useToast();
  const [searchParams] = useSearchParams();

  const initialTab = searchParams.get('tab');
  const [tab, setTab] = useState<'users' | 'jobs' | 'applications'>(
    initialTab === 'jobs' || initialTab === 'applications' ? initialTab : 'users'
  );
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [roleFilter, setRoleFilter] = useState(searchParams.get('role') || 'all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [createAdminOpen, setCreateAdminOpen] = useState(false);
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, jRes, aRes] = await Promise.all([
        apiFetch<{ items: AdminUserRow[] }>('/api/admin/users'),
        apiFetch<{ items: Job[] }>('/api/admin/jobs'),
        apiFetch<{ items: Application[] }>('/api/admin/applications'),
      ]);
      setUsers(uRes.items);
      setJobs(jRes.items);
      setApplications(aRes.items);
    } catch (err) {
      notify('Load error', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [apiFetch, notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleUserStatus = async (target: AdminUserRow) => {
    const nextStatus = target.status === 'active' ? 'suspended' : 'active';
    try {
      const res = await apiFetch<{ user: AdminUserRow }>(`/api/admin/users/${target.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.user) {
        setUsers((prev) => prev.map((u) => (u.id === target.id ? { ...u, ...res.user } : u)));
      }
      notify(`User ${nextStatus}`, 'success');
    } catch (err) {
      notify('Update failed', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const handleVerifyRecruiter = async (target: AdminUserRow) => {
    try {
      const res = await apiFetch<{ user: AdminUserRow }>(`/api/admin/users/${target.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ verified: !target.verified }),
      });
      if (res.user) {
        setUsers((prev) => prev.map((u) => (u.id === target.id ? { ...u, ...res.user } : u)));
      }
      notify(target.verified ? 'Verification revoked' : 'Recruiter verified', 'success');
    } catch (err) {
      notify('Update failed', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteUser = async (id: string) => {
    try {
      await apiFetch(`/api/admin/users/${id}`, { method: 'DELETE' });
      setUsers((prev) => prev.filter((u) => u.id !== id));
      notify('User account removed', 'info');
    } catch (err) {
      notify('Delete failed', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const handleModerateJob = async (jobId: string, moderationStatus: ModerationStatus) => {
    try {
      await apiFetch(`/api/admin/jobs/${jobId}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ moderationStatus }),
      });
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, moderationStatus } : j))
      );
      notify(`Listing marked ${moderationStatus}`, 'success');
    } catch (err) {
      notify('Moderation failed', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    try {
      await apiFetch(`/api/jobs/${jobId}`, { method: 'DELETE' });
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
      setApplications((prev) => prev.filter((a) => a.jobId !== jobId));
      notify('Inappropriate or obsolete listing removed', 'info');
    } catch (err) {
      notify('Delete failed', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.companyName || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingAdmin(true);
    try {
      const res = await apiFetch<{ user: AdminUserRow }>('/api/admin/admins', {
        method: 'POST',
        body: JSON.stringify({
          name: newAdminName,
          email: newAdminEmail,
          password: newAdminPassword,
        }),
      });
      setUsers((prev) => [res.user, ...prev]);
      setNewAdminName('');
      setNewAdminEmail('');
      setNewAdminPassword('');
      setCreateAdminOpen(false);
      notify('Administrator created', 'success', `${res.user.email} can now sign in.`);
    } catch (err) {
      notify('Unable to create administrator', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setCreatingAdmin(false);
    }
  };

  return (
    <PortalLayout
      breadcrumb="Users & Moderation"
      title="Platform Users, Listings & Activity"
      subtitle="Manage student and recruiter accounts, moderate job postings, and audit applications."
      actions={
        currentUser?.role === 'super_admin' ? (
          <button
            type="button"
            onClick={() => setCreateAdminOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 whitespace-nowrap"
          >
            <ShieldPlus className="w-4 h-4" />
            Create Admin Account
          </button>
        ) : undefined
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] dark:border-slate-800 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setTab('users')}
              className={`px-4 py-1.5 text-xs font-semibold rounded transition-colors ${
                tab === 'users'
                  ? 'bg-white dark:bg-slate-900 text-[#172554] dark:text-white shadow-xs'
                  : 'text-[#64748B] dark:text-slate-400'
              }`}
            >
              Users ({users.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('jobs')}
              className={`px-4 py-1.5 text-xs font-semibold rounded transition-colors ${
                tab === 'jobs'
                  ? 'bg-white dark:bg-slate-900 text-[#172554] dark:text-white shadow-xs'
                  : 'text-[#64748B] dark:text-slate-400'
              }`}
            >
              Job Listings ({jobs.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('applications')}
              className={`px-4 py-1.5 text-xs font-semibold rounded transition-colors ${
                tab === 'applications'
                  ? 'bg-white dark:bg-slate-900 text-[#172554] dark:text-white shadow-xs'
                  : 'text-[#64748B] dark:text-slate-400'
              }`}
            >
              Applications ({applications.length})
            </button>
          </div>

          {tab === 'users' && (
            <div className="flex items-center gap-2">
              <select
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              >
                <option value="all">All Roles</option>
                <option value="student">Students</option>
                <option value="recruiter">Recruiters</option>
                <option value="admin">Administrators</option>
                <option value="super_admin">Super Admins</option>
              </select>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search user or email..."
                  className="pl-8 pr-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <div className="h-64 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900" />
        ) : tab === 'users' ? (
          <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/50 text-[11px] font-semibold text-[#64748B]">
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Organization</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Joined</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {u.name}
                          {u.isSample ? ' (Sample)' : ''}
                        </p>
                        <p className="text-[11px] text-slate-500">{u.email}</p>
                      </td>
                      <td className="py-3.5 px-4 capitalize font-medium">
                        {u.role === 'super_admin' ? 'Super Admin' : u.role}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">
                        {u.companyName || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-medium capitalize ${
                            u.status === 'active'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 tabular-nums text-slate-500">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                        {u.role === 'recruiter' && (
                          <button
                            type="button"
                            onClick={() => handleVerifyRecruiter(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            {u.verified ? 'Verified' : 'Verify'}
                          </button>
                        )}
                        {u.id !== currentUser?.id &&
                          u.role !== 'super_admin' &&
                          (u.role !== 'admin' || currentUser?.role === 'super_admin') && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleUserStatus(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              {u.status === 'active' ? (
                                <>
                                  <UserX className="w-3.5 h-3.5" />
                                  Suspend
                                </>
                              ) : (
                                <>
                                  <UserCheck className="w-3.5 h-3.5" />
                                  Activate
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u.id)}
                              aria-label="Delete user"
                              className="p-1.5 rounded-md border border-rose-200 dark:border-rose-900 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : tab === 'jobs' ? (
          <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/50 text-[11px] font-semibold text-[#64748B]">
                    <th className="py-3 px-4">Title</th>
                    <th className="py-3 px-4">Company</th>
                    <th className="py-3 px-4">Moderation</th>
                    <th className="py-3 px-4 text-right">Applicants</th>
                    <th className="py-3 px-4 text-right">Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]/80 dark:divide-slate-800 text-xs">
                  {jobs.map((j) => (
                    <tr key={j.id}>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#0F172A] dark:text-slate-100">
                          {j.title}
                          {j.isSample ? ' (Sample)' : ''}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          {j.jobType} · {j.location}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">{j.company?.name || '—'}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-medium capitalize ${getModerationStatusStyle(
                            j.moderationStatus
                          )}`}
                        >
                          {j.moderationStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        {j.applicantCount ?? 0}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleModerateJob(j.id, 'approved')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 text-white font-medium hover:bg-emerald-500"
                        >
                          <Check className="w-3 h-3" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleModerateJob(j.id, 'rejected')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-medium"
                        >
                          <X className="w-3 h-3" />
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteJob(j.id)}
                          aria-label="Delete job"
                          className="p-1.5 rounded-md border border-rose-200 dark:border-rose-900 text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/50 text-[11px] font-semibold text-[#64748B]">
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Opportunity</th>
                    <th className="py-3 px-4">Company</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {applications.map((a) => (
                    <tr key={a.id}>
                      <td className="py-3.5 px-4 font-semibold">{a.student?.name || '—'}</td>
                      <td className="py-3.5 px-4">{a.job?.title || '—'}</td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">
                        {a.company?.name || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${getApplicationStatusStyle(
                            a.status
                          )}`}
                        >
                          {a.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-slate-500">
                        {formatDate(a.updatedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {createAdminOpen && currentUser?.role === 'super_admin' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-admin-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
        >
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E2E8F0] dark:border-slate-800">
              <h2
                id="create-admin-title"
                className="text-base font-bold text-[#172554] dark:text-white"
              >
                Create Administrator Account
              </h2>
              <button
                type="button"
                onClick={() => setCreateAdminOpen(false)}
                aria-label="Close modal"
                className="p-1 rounded-md text-[#64748B] hover:text-[#1E293B] dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAdmin} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="e.g., Priya Nair"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Work Email Address
                </label>
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="ops.admin@skillbridge.edu"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Password (min 8 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                  placeholder="Enter a strong password"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateAdminOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#64748B] hover:text-[#1E293B] dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingAdmin}
                  className="px-4 py-2 rounded-lg bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-slate-900 dark:hover:bg-blue-500 disabled:opacity-60"
                >
                  {creatingAdmin ? 'Creating...' : 'Provision Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
