import path from 'path';

export const UPLOAD_ROOT = path.resolve(process.cwd(), 'uploads');
export const RESUMES_DIR = path.resolve(UPLOAD_ROOT, 'resumes');

export function isPlainString(val: unknown, maxLen = 5000): val is string {
  return typeof val === 'string' && val.length <= maxLen;
}

export function sanitizeString(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

export function isValidEmail(email: unknown): email is string {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (trimmed.length < 5 || trimmed.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidPassword(password: unknown): password is string {
  return typeof password === 'string' && password.length >= 8 && password.length <= 128;
}

export function isValidHttpUrl(url: unknown): boolean {
  if (!url) return true;
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeStringArray(arr: unknown, maxItems = 30, maxLen = 120): string[] {
  if (!Array.isArray(arr)) return [];
  const cleaned: string[] = [];
  for (const item of arr) {
    if (typeof item === 'string') {
      const s = item.trim().slice(0, maxLen);
      if (s && !cleaned.includes(s)) {
        cleaned.push(s);
      }
    }
    if (cleaned.length >= maxItems) break;
  }
  return cleaned;
}

export function resolveSafeResumePath(filename: string): string | null {
  if (!filename || typeof filename !== 'string') return null;
  const baseName = path.basename(filename);
  if (!/^[a-zA-Z0-9._-]+$/.test(baseName)) return null;
  const resolved = path.resolve(RESUMES_DIR, baseName);
  if (!resolved.startsWith(RESUMES_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

export function calculateProfileCompletion(profile: {
  headline?: string;
  bio?: string;
  phone?: string;
  location?: string;
  skills?: string[];
  education?: unknown[];
  experience?: unknown[];
  portfolioUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  resume?: unknown;
}): number {
  let score = 0;
  if (profile.headline?.trim()) score += 15;
  if (profile.bio?.trim()) score += 10;
  if (profile.phone?.trim() && profile.location?.trim()) score += 10;
  if (Array.isArray(profile.skills) && profile.skills.length >= 3) score += 15;
  if (Array.isArray(profile.education) && profile.education.length >= 1) score += 20;
  if (Array.isArray(profile.experience) && profile.experience.length >= 1) score += 10;
  if (profile.portfolioUrl?.trim() || profile.githubUrl?.trim() || profile.linkedinUrl?.trim()) {
    score += 5;
  }
  if (profile.resume) score += 15;
  return Math.min(100, score);
}
