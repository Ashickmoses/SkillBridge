import { KeyRound, ShieldCheck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { PublicFooter } from '../components/PublicFooter.tsx';
import { PublicHeader } from '../components/PublicHeader.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { dashboardPathForRole } from '../utils/format.ts';

export function LoginPage() {
  const { login, demoLogin, loading } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [mode, setMode] = useState<'standard' | 'admin'>('standard');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const [adminStatus, setAdminStatus] = useState<{
    configured: boolean;
    database: string;
  } | null>(null);

  useEffect(() => {
    fetch('/api/auth/admin/status')
      .then((r) => r.json())
      .then((data) => setAdminStatus(data))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const signedIn = await login(email, password);
      notify('Signed in', 'success', `Welcome back, ${signedIn.name}.`);
      navigate(fromPath || dashboardPathForRole(signedIn.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  const handleDemo = async (role: 'student' | 'recruiter') => {
    setError('');
    try {
      const signedIn = await demoLogin(role);
      notify('Sample Session Active', 'success', `Exploring as ${signedIn.name}.`);
      navigate(dashboardPathForRole(signedIn.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start sample session.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100">
      <PublicHeader />

      <main className="flex-1 flex items-center justify-center px-4 py-12 bg-[#F8FAFC] dark:bg-slate-950">
        <div className="w-full max-w-md rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-xl font-bold text-[#172554] dark:text-white">
              Sign in to SkillBridge
            </h1>
          </div>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Access your student, recruiter, or administrator workspace.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-1 p-1 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] dark:border-slate-800 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                setMode('standard');
                setError('');
              }}
              className={`py-2 text-xs font-semibold rounded transition-colors ${
                mode === 'standard'
                  ? 'bg-white dark:bg-slate-900 text-[#172554] dark:text-white shadow-xs'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              Student / Recruiter
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('admin');
                setError('');
              }}
              className={`py-2 text-xs font-semibold rounded transition-colors ${
                mode === 'admin'
                  ? 'bg-white dark:bg-slate-900 text-[#172554] dark:text-white shadow-xs'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              Administrator
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'admin' && adminStatus && !adminStatus.configured && (
              <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/40 p-3.5 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                <p className="font-semibold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  Super Admin Account Not Provisioned
                </p>
                <p className="mt-1">
                  Configure <span className="font-mono">SUPER_ADMIN_NAME</span>,{' '}
                  <span className="font-mono">SUPER_ADMIN_EMAIL</span>, and{' '}
                  <span className="font-mono">SUPER_ADMIN_PASSWORD</span> in your server environment
                  and run <span className="font-mono">npm run seed:super-admin</span>.
                </p>
              </div>
            )}

            {mode === 'admin' && adminStatus?.configured && (
              <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/50 p-3 text-xs text-[#64748B] dark:text-slate-300 flex items-center gap-2">
                <KeyRound className="w-4 h-4 shrink-0 text-[#172554] dark:text-blue-400" />
                <span>
                  Authenticate with your provisioned Administrator or Super Admin email and password.
                </span>
              </div>
            )}

            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-[#0F172A] dark:text-slate-300 mb-1.5"
              >
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={mode === 'admin' ? 'admin@company.com' : 'you@university.edu'}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-[#0F172A] dark:text-slate-300 mb-1.5"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-sm font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 transition-colors disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {mode === 'standard' && (
            <div className="mt-6 pt-5 border-t border-[#E2E8F0] dark:border-slate-800">
              <p className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
                Sample Accounts (Evaluation Preview)
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemo('student')}
                  className="px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
                >
                  Sample Student
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemo('recruiter')}
                  className="px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
                >
                  Sample Recruiter
                </button>
              </div>
            </div>
          )}

          <p className="mt-6 text-center text-xs text-[#64748B] dark:text-slate-400">
            New to SkillBridge?{' '}
            <Link to="/register" className="font-semibold text-[#2563EB] dark:text-blue-400 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
