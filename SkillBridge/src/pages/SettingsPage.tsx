import { Lock, Moon, Save, Sun } from 'lucide-react';
import React, { useState } from 'react';
import { PortalLayout } from '../components/PortalLayout.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { useToast } from '../context/ToastContext.tsx';

export function SettingsPage() {
  const { user, apiFetch, refreshMe } = useAuth();
  const { theme, setTheme } = useTheme();
  const { notify } = useToast();

  const [emailNotifications, setEmailNotifications] = useState(
    user?.preferences?.emailNotifications ?? true
  );
  const [applicationUpdates, setApplicationUpdates] = useState(
    user?.preferences?.applicationUpdates ?? true
  );
  const [jobRecommendations, setJobRecommendations] = useState(
    user?.preferences?.jobRecommendations ?? true
  );
  const [profileVisible, setProfileVisible] = useState(
    user?.preferences?.profileVisible ?? true
  );
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      await apiFetch('/api/settings/preferences', {
        method: 'PUT',
        body: JSON.stringify({
          preferences: {
            emailNotifications,
            applicationUpdates,
            jobRecommendations,
            profileVisible,
          },
        }),
      });
      await refreshMe();
      notify('Preferences saved', 'success');
    } catch (err) {
      notify('Unable to save preferences', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingPrefs(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      await apiFetch('/api/auth/password', {
        method: 'PATCH',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      notify('Password changed successfully', 'success');
    } catch (err) {
      notify('Password update failed', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <PortalLayout
      breadcrumb="Settings"
      title="Account & Workspace Settings"
      subtitle="Manage appearance, notification preferences, and account security."
    >
      <div className="max-w-3xl space-y-6">
        <section className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="text-base font-bold text-[#172554] dark:text-white">
            Interface Theme
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
            Switch between crisp daylight surfaces and high-contrast dark mode.
          </p>
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-md border text-xs font-semibold transition-colors ${
                theme === 'light'
                  ? 'bg-[#172554] text-white border-[#172554]'
                  : 'border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-300'
              }`}
            >
              <Sun className="w-4 h-4" />
              Light Mode
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-md border text-xs font-semibold transition-colors ${
                theme === 'dark'
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-300'
              }`}
            >
              <Moon className="w-4 h-4" />
              Dark Mode
            </button>
          </div>
        </section>

        <form
          onSubmit={handleSavePreferences}
          className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#172554] dark:text-white">
            Notification &amp; Privacy Preferences
          </h2>

          <label className="flex items-center justify-between gap-4 py-1 text-sm text-[#0F172A] dark:text-slate-200 cursor-pointer">
            <span>Email &amp; portal notifications</span>
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="w-4 h-4 accent-[#2563EB]"
            />
          </label>
          <label className="flex items-center justify-between gap-4 py-1 text-sm text-[#0F172A] dark:text-slate-200 cursor-pointer">
            <span>Application status transition alerts</span>
            <input
              type="checkbox"
              checked={applicationUpdates}
              onChange={(e) => setApplicationUpdates(e.target.checked)}
              className="w-4 h-4 accent-[#2563EB]"
            />
          </label>
          <label className="flex items-center justify-between gap-4 py-1 text-sm text-[#0F172A] dark:text-slate-200 cursor-pointer">
            <span>Skill-matched job recommendations</span>
            <input
              type="checkbox"
              checked={jobRecommendations}
              onChange={(e) => setJobRecommendations(e.target.checked)}
              className="w-4 h-4 accent-[#2563EB]"
            />
          </label>
          <label className="flex items-center justify-between gap-4 py-1 text-sm text-[#0F172A] dark:text-slate-200 cursor-pointer">
            <span>Allow recruiters to inspect profile when applying</span>
            <input
              type="checkbox"
              checked={profileVisible}
              onChange={(e) => setProfileVisible(e.target.checked)}
              className="w-4 h-4 accent-[#2563EB]"
            />
          </label>

          <div className="pt-2">
            <button
              type="submit"
              disabled={savingPrefs}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500"
            >
              <Save className="w-3.5 h-3.5" />
              {savingPrefs ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>

        <form
          onSubmit={handlePasswordChange}
          className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#172554] dark:text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#64748B]" />
            Password &amp; Security
          </h2>
          {user?.isSample ? (
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Password changes are disabled for sample preview accounts. Register a personal account
              to manage credentials.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-300 mb-1.5">
                    Current Password
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-300 mb-1.5">
                    New Password (min 8 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingPw}
                className="px-4 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
              >
                {savingPw ? 'Updating...' : 'Update Password'}
              </button>
            </>
          )}
        </form>
      </div>
    </PortalLayout>
  );
}
