import {
  BarChart3,
  Bell,
  Bookmark,
  Briefcase,
  Building2,
  Check,
  ClipboardList,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PlusCircle,
  Settings,
  ShieldCheck,
  Sun,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import type { NotificationItem } from '../types.ts';
import { formatRelativeTime } from '../utils/format.ts';

interface PortalLayoutProps {
  breadcrumb: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function PortalLayout({
  breadcrumb,
  title,
  subtitle,
  actions,
  children,
}: PortalLayoutProps) {
  const { user, unreadCount, apiFetch, logout, refreshMe } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (notifOpen && user) {
      apiFetch<{ items: NotificationItem[] }>('/api/notifications')
        .then((res) => setNotifications(res.items))
        .catch(() => {});
    }
  }, [notifOpen, user, apiFetch]);

  const handleMarkRead = async (id: string, link?: string) => {
    try {
      await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      await refreshMe();
      if (link) {
        setNotifOpen(false);
        navigate(link);
      }
    } catch {
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      await refreshMe();
    } catch {
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const studentNav = [
    { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/jobs', label: 'Browse Jobs', icon: Briefcase },
    { to: '/internships', label: 'Internships', icon: GraduationCap },
    { to: '/student/applications', label: 'Applications', icon: ClipboardList },
    { to: '/student/saved', label: 'Saved Jobs', icon: Bookmark },
    { to: '/student/profile', label: 'My Profile', icon: UserCircle },
    { to: '/student/resume', label: 'Resume Manager', icon: FileText },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const recruiterNav = [
    { to: '/recruiter/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/recruiter/post-job', label: 'Post a Job', icon: PlusCircle },
    { to: '/recruiter/applicants', label: 'Applicants & Jobs', icon: Users },
    { to: '/recruiter/profile', label: 'Company Profile', icon: Building2 },
    { to: '/jobs', label: 'Public Job Board', icon: Briefcase },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const adminNav = [
    { to: '/admin/dashboard', label: 'Admin Overview', icon: ShieldCheck },
    { to: '/admin/users', label: 'Users & Moderation', icon: Users },
    { to: '/jobs', label: 'Live Job Board', icon: Briefcase },
    { to: '/internships', label: 'Internships', icon: GraduationCap },
    { to: '/analytics', label: 'Platform Analytics', icon: BarChart3 },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const isAdminRole = user?.role === 'admin' || user?.role === 'super_admin';

  const navItems = isAdminRole
    ? adminNav
    : user?.role === 'recruiter'
      ? recruiterNav
      : studentNav;

  const roleLabel =
    user?.role === 'super_admin'
      ? 'Super Admin'
      : user?.role === 'admin'
        ? 'Administrator'
        : user?.role === 'recruiter'
          ? 'Recruiter'
          : 'Student';

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-[#E2E8F0] dark:border-slate-800">
      <div className="h-15 px-5 flex items-center justify-between border-b border-[#E2E8F0] dark:border-slate-800">
        <Link
          to="/"
          className="font-display text-base font-bold tracking-tight text-[#172554] dark:text-white whitespace-nowrap"
        >
          SkillBridge
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-md text-[#64748B] hover:text-[#0F172A] dark:hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-3.5 border-b border-[#E2E8F0]/80 dark:border-slate-800">
        <div className="flex items-center gap-3">
          {user?.avatarUrl && !user.avatarUrl.startsWith('/src/assets/images/') ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-md object-cover border border-[#E2E8F0] dark:border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white font-semibold text-xs flex items-center justify-center shrink-0">
              {user?.name
                ?.split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase() || 'SB'}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100 truncate">
              {user?.name}
            </p>
            <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">
              {roleLabel}
              {user?.isSample ? ' · Sample' : ''}
            </p>
          </div>
        </div>
      </div>

      <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-md text-[13px] font-medium transition-colors duration-150 whitespace-nowrap ${
                  isActive
                    ? 'bg-[#172554] text-white dark:bg-[#2563EB] dark:text-white'
                    : 'text-[#64748B] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 hover:text-[#0F172A] dark:hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#E2E8F0] dark:border-slate-800">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-[13px] font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors duration-150"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 flex">
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-dvh">
        <SidebarContent />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[85vw] h-full pb-[env(safe-area-inset-bottom)]">
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-15 bg-white dark:bg-slate-900 border-b border-[#E2E8F0] dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar menu"
              className="lg:hidden p-2 rounded-md border border-[#E2E8F0] dark:border-slate-800 text-[#0F172A] dark:text-slate-200"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 truncate">
              <span className="font-semibold text-[#172554] dark:text-slate-100">{roleLabel}</span>
              <span className="mx-2" aria-hidden="true">/</span>
              <span>{breadcrumb}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-md border border-[#E2E8F0] dark:border-slate-800 text-[#64748B] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Open notifications"
                className="relative p-2 rounded-md border border-[#E2E8F0] dark:border-slate-800 text-[#64748B] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors inline-flex items-center"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="ml-1.5 text-xs font-mono font-semibold text-[#2563EB] dark:text-blue-400 tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-96 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#0F172A] dark:text-slate-100">
                      Notifications
                    </span>
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-blue-400 hover:underline"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Mark all read
                    </button>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-[#E2E8F0]/70 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <p className="p-6 text-center text-xs text-[#64748B] dark:text-slate-400">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.slice(0, 10).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleMarkRead(n.id, n.link)}
                          className={`w-full text-left px-4 py-3 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60 transition-colors ${
                            !n.read ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#0F172A] dark:text-slate-100 truncate">
                              {n.title}
                            </span>
                            <span className="text-[11px] text-[#64748B] tabular-nums shrink-0">
                              {formatRelativeTime(n.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                            {n.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#E2E8F0] dark:border-slate-800">
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#172554] dark:text-white">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">{subtitle}</p>
              )}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-3 sm:shrink-0">{actions}</div>}
          </div>

          <div className="mt-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
