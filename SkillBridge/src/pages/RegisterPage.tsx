import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PublicFooter } from '../components/PublicFooter.tsx';
import { PublicHeader } from '../components/PublicHeader.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { dashboardPathForRole } from '../utils/format.ts';

export function RegisterPage() {
  const { register, loading } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const initialRole = params.get('role') === 'recruiter' ? 'recruiter' : 'student';
  const [role, setRole] = useState<'student' | 'recruiter'>(initialRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyIndustry, setCompanyIndustry] = useState('');
  const [companyHeadquarters, setCompanyHeadquarters] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const user = await register({
        name,
        email,
        password,
        role,
        companyName: role === 'recruiter' ? companyName : undefined,
        companyIndustry: role === 'recruiter' ? companyIndustry : undefined,
        companyHeadquarters: role === 'recruiter' ? companyHeadquarters : undefined,
        companyWebsite: role === 'recruiter' ? companyWebsite : undefined,
      });
      notify('Account created', 'success', `Welcome to SkillBridge, ${user.name}.`);
      navigate(dashboardPathForRole(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100">
      <PublicHeader />

      <main className="flex-1 flex items-center justify-center px-4 py-12 bg-[#F8FAFC] dark:bg-slate-950">
        <div className="w-full max-w-lg rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
          <h1 className="text-xl font-bold text-[#172554] dark:text-white">
            Create your SkillBridge account
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Select your role to initialize a personalized career or hiring workspace.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-1 p-1 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] dark:border-slate-800 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setRole('student')}
              className={`py-2 text-xs font-semibold rounded transition-colors ${
                role === 'student'
                  ? 'bg-white dark:bg-slate-900 text-[#172554] dark:text-white shadow-xs'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              Student / Fresher
            </button>
            <button
              type="button"
              onClick={() => setRole('recruiter')}
              className={`py-2 text-xs font-semibold rounded transition-colors ${
                role === 'recruiter'
                  ? 'bg-white dark:bg-slate-900 text-[#172554] dark:text-white shadow-xs'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              Recruiter / Employer
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-md border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Riya Kapoor"
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-300 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={role === 'student' ? 'riya@college.edu' : 'riya@company.com'}
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-300 mb-1.5">
                Password (minimum 8 characters)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a secure password"
                className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            {role === 'recruiter' && (
              <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 space-y-4">
                <p className="text-xs font-semibold text-[#172554] dark:text-slate-200">
                  Organization Details
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-300 mb-1.5">
                      Company Name
                    </label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Acme Cloud Systems"
                      className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-300 mb-1.5">
                      Industry
                    </label>
                    <input
                      type="text"
                      value={companyIndustry}
                      onChange={(e) => setCompanyIndustry(e.target.value)}
                      placeholder="Software & AI"
                      className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-300 mb-1.5">
                      Headquarters
                    </label>
                    <input
                      type="text"
                      value={companyHeadquarters}
                      onChange={(e) => setCompanyHeadquarters(e.target.value)}
                      placeholder="Bengaluru, India"
                      className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-300 mb-1.5">
                      Website (optional)
                    </label>
                    <input
                      type="url"
                      value={companyWebsite}
                      onChange={(e) => setCompanyWebsite(e.target.value)}
                      placeholder="https://company.com"
                      className="w-full px-3.5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-sm font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 transition-colors disabled:opacity-60"
            >
              {loading ? 'Creating account...' : `Create ${role === 'student' ? 'Student' : 'Recruiter'} Account`}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#64748B] dark:text-slate-400">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#2563EB] dark:text-blue-400 hover:underline">
              Sign in instead
            </Link>
          </p>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
