import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import type { Company, RecruiterProfile, SafeUser, StudentProfile } from '../types.ts';

interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: 'student' | 'recruiter';
  companyName?: string;
  companyIndustry?: string;
  companyHeadquarters?: string;
  companyWebsite?: string;
}

interface AuthContextValue {
  user: SafeUser | null;
  token: string | null;
  studentProfile: StudentProfile | null;
  recruiterProfile: RecruiterProfile | null;
  company: Company | null;
  unreadCount: number;
  loading: boolean;
  login: (email: string, password: string) => Promise<SafeUser>;
  register: (payload: RegisterPayload) => Promise<SafeUser>;
  demoLogin: (role: 'student' | 'recruiter') => Promise<SafeUser>;
  logout: () => void;
  refreshMe: (overrideToken?: string) => Promise<void>;
  apiFetch: <T = unknown>(url: string, init?: RequestInit) => Promise<T>;
  downloadResumeFile: (filename: string, originalName?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);

  const [user, setUser] = useState<SafeUser | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [recruiterProfile, setRecruiterProfile] = useState<RecruiterProfile | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);

  const applyToken = (nextToken: string | null) => {
    tokenRef.current = nextToken;
    setToken(nextToken);
  };

  const clearSessionState = useCallback(() => {
    applyToken(null);
    setUser(null);
    setStudentProfile(null);
    setRecruiterProfile(null);
    setCompany(null);
    setUnreadCount(0);
  }, []);

  const apiFetch = useCallback(async <T = unknown,>(url: string, init: RequestInit = {}): Promise<T> => {
    const headers = new Headers(init.headers || {});
    if (tokenRef.current) {
      headers.set('Authorization', `Bearer ${tokenRef.current}`);
    }
    if (!(init.body instanceof FormData) && !headers.has('Content-Type') && init.body) {
      headers.set('Content-Type', 'application/json');
    }

    const res = await fetch(url, { ...init, headers });
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json() : await res.text();
    if (!res.ok) {
      const msg =
        typeof data === 'object' && data !== null && 'error' in data
          ? String((data as { error: string }).error)
          : `Request failed (${res.status})`;
      throw new Error(msg);
    }
    return data as T;
  }, []);

  const refreshMe = useCallback(
    async (overrideToken?: string) => {
      const activeToken = overrideToken ?? tokenRef.current;
      if (!activeToken) return;
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (!res.ok) {
        clearSessionState();
        return;
      }
      const data = await res.json();
      setUser(data.user);
      setStudentProfile(data.studentProfile ?? null);
      setRecruiterProfile(data.recruiterProfile ?? null);
      setCompany(data.company ?? null);
      setUnreadCount(data.unreadCount ?? 0);
    },
    [clearSessionState]
  );

  const authenticateSession = async (endpoint: string, payload: unknown): Promise<SafeUser> => {
    setLoading(true);
    try {
      const data = await apiFetch<{ token: string; user: SafeUser }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      applyToken(data.token);
      setUser(data.user);
      await refreshMe(data.token);
      return data.user;
    } finally {
      setLoading(false);
    }
  };

  const login = (email: string, password: string): Promise<SafeUser> =>
    authenticateSession('/api/auth/login', { email, password });

  const register = (payload: RegisterPayload): Promise<SafeUser> =>
    authenticateSession('/api/auth/register', payload);

  const demoLogin = (role: 'student' | 'recruiter'): Promise<SafeUser> =>
    authenticateSession('/api/auth/demo', { role });

  const logout = () => {
    clearSessionState();
  };

  const downloadResumeFile = async (filename: string, originalName?: string) => {
    if (!tokenRef.current) {
      throw new Error('Please sign in to download resumes.');
    }
    const res = await fetch(`/api/resumes/${encodeURIComponent(filename)}`, {
      headers: { Authorization: `Bearer ${tokenRef.current}` },
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || 'Unable to download resume file.');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = originalName || filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        studentProfile,
        recruiterProfile,
        company,
        unreadCount,
        loading,
        login,
        register,
        demoLogin,
        logout,
        refreshMe,
        apiFetch,
        downloadResumeFile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
