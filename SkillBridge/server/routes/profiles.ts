import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Router, type Response } from 'express';
import multer from 'multer';
import type { EducationEntry, ExperienceEntry } from '../../src/types.ts';
import { store } from '../db/store.ts';
import {
  authenticateRequired,
  requireRole,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import {
  isPlainString,
  isValidHttpUrl,
  RESUMES_DIR,
  resolveSafeResumePath,
  sanitizeString,
  sanitizeStringArray,
} from '../utils/validation.ts';

const router = Router();

fs.mkdirSync(RESUMES_DIR, { recursive: true });

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.doc', '.docx']);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(RESUMES_DIR, { recursive: true });
      cb(null, RESUMES_DIR);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.pdf';
      const unique = `res_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${safeExt}`;
      cb(null, unique);
    },
  }),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new Error('Only PDF, DOC, and DOCX resume files up to 5 MB are allowed.'));
      return;
    }
    cb(null, true);
  },
});

router.get(
  '/student',
  authenticateRequired,
  requireRole('student'),
  async (req: AuthenticatedRequest, res) => {
    const profile = await store.getStudentProfile(req.user!.id);
    const user = await store.getUserById(req.user!.id);
    res.json({
      user: user ? store.sanitizeUser(user) : null,
      profile: profile || null,
    });
  }
);

router.put(
  '/student',
  authenticateRequired,
  requireRole('student'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const body = req.body ?? {};
      const {
        name,
        headline,
        bio,
        phone,
        location,
        skills,
        preferredRoles,
        education,
        experience,
        portfolioUrl,
        githubUrl,
        linkedinUrl,
        placementStory,
      } = body;

      if (portfolioUrl && !isValidHttpUrl(portfolioUrl)) {
        res.status(400).json({ error: 'Portfolio URL must begin with http:// or https://.' });
        return;
      }
      if (githubUrl && !isValidHttpUrl(githubUrl)) {
        res.status(400).json({ error: 'GitHub URL must begin with http:// or https://.' });
        return;
      }
      if (linkedinUrl && !isValidHttpUrl(linkedinUrl)) {
        res.status(400).json({ error: 'LinkedIn URL must begin with http:// or https://.' });
        return;
      }

      if (isPlainString(name, 100) && name.trim().length >= 2) {
        await store.updateUser(req.user!.id, { name: sanitizeString(name, 100) });
      }

      const cleanEducation: EducationEntry[] = Array.isArray(education)
        ? education.slice(0, 10).map((e: Record<string, unknown>) => ({
            id: sanitizeString(e.id, 40) || store.newId('edu'),
            institution: sanitizeString(e.institution, 150),
            degree: sanitizeString(e.degree, 80),
            fieldOfStudy: sanitizeString(e.fieldOfStudy, 100),
            startYear: sanitizeString(e.startYear, 12),
            endYear: sanitizeString(e.endYear, 12),
            gpa: sanitizeString(e.gpa, 20),
          }))
        : [];

      const cleanExperience: ExperienceEntry[] = Array.isArray(experience)
        ? experience.slice(0, 10).map((e: Record<string, unknown>) => ({
            id: sanitizeString(e.id, 40) || store.newId('exp'),
            title: sanitizeString(e.title, 120),
            company: sanitizeString(e.company, 120),
            location: sanitizeString(e.location, 100),
            startDate: sanitizeString(e.startDate, 30),
            endDate: sanitizeString(e.endDate, 30),
            current: Boolean(e.current),
            description: sanitizeString(e.description, 1000),
          }))
        : [];

      const profilePatch: Record<string, unknown> = {
        headline: sanitizeString(headline, 200),
        bio: sanitizeString(bio, 2000),
        phone: sanitizeString(phone, 40),
        location: sanitizeString(location, 120),
        skills: sanitizeStringArray(skills, 30, 50),
        preferredRoles: sanitizeStringArray(preferredRoles, 10, 80),
        education: cleanEducation,
        experience: cleanExperience,
        portfolioUrl: sanitizeString(portfolioUrl, 300),
        githubUrl: sanitizeString(githubUrl, 300),
        linkedinUrl: sanitizeString(linkedinUrl, 300),
      };

      if (placementStory && typeof placementStory === 'object') {
        const allApps = await store.getApplications();
        const hasPlacement = allApps.some(
          (a) => a.studentId === req.user!.id && !a.isSample && a.status === 'Selected'
        );
        if (hasPlacement) {
          profilePatch.placementStory = {
            quote: sanitizeString(placementStory.quote, 400),
            permissionGranted: Boolean(placementStory.permissionGranted),
            updatedAt: new Date().toISOString(),
          };
        }
      }

      const updated = await store.upsertStudentProfile(req.user!.id, profilePatch);

      const user = await store.getUserById(req.user!.id);
      res.json({
        user: user ? store.sanitizeUser(user) : null,
        profile: updated,
      });
    } catch (err) {
      console.error('[Student Profile Update Error]', err);
      res.status(500).json({ error: 'Unable to save student profile.' });
    }
  }
);

router.post(
  '/resume',
  authenticateRequired,
  requireRole('student'),
  (req, res, next) => {
    upload.single('resume')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Resume upload validation failed.' });
        return;
      }
      next();
    });
  },
  async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'Please select a PDF, DOC, or DOCX file.' });
        return;
      }

      const existingProfile = await store.getStudentProfile(req.user!.id);
      removeOldResumeFile(existingProfile?.resume?.filename);

      const metadata = {
        filename: req.file.filename,
        originalName: sanitizeString(req.file.originalname, 150) || 'Resume.pdf',
        mimeType: req.file.mimetype,
        sizeBytes: req.file.size,
        uploadedAt: new Date().toISOString(),
      };

      const updated = await store.upsertStudentProfile(req.user!.id, {
        resume: metadata,
      });

      res.json({ profile: updated, resume: metadata });
    } catch (err) {
      console.error('[Resume Upload Error]', err);
      res.status(500).json({ error: 'Unable to upload resume.' });
    }
  }
);

router.delete(
  '/resume',
  authenticateRequired,
  requireRole('student'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const existing = await store.getStudentProfile(req.user!.id);
      removeOldResumeFile(existing?.resume?.filename);
      const updated = await store.upsertStudentProfile(req.user!.id, {
        resume: null,
      });
      res.json({ profile: updated });
    } catch (err) {
      console.error('[Resume Delete Error]', err);
      res.status(500).json({ error: 'Unable to remove resume.' });
    }
  }
);

router.get(
  '/recruiter',
  authenticateRequired,
  requireRole('recruiter'),
  async (req: AuthenticatedRequest, res) => {
    const user = await store.getUserById(req.user!.id);
    const recruiterProfile = await store.getRecruiterProfile(req.user!.id);
    const company = recruiterProfile
      ? await store.getCompanyById(recruiterProfile.companyId)
      : undefined;
    res.json({
      user: user ? store.sanitizeUser(user) : null,
      recruiterProfile: recruiterProfile || null,
      company: company || null,
    });
  }
);

router.put(
  '/recruiter',
  authenticateRequired,
  requireRole('recruiter'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const body = req.body ?? {};
      const {
        name,
        title,
        phone,
        department,
        linkedinUrl,
        companyName,
        industry,
        size,
        headquarters,
        website,
        logoUrl,
        description,
      } = body;

      if (linkedinUrl && !isValidHttpUrl(linkedinUrl)) {
        res.status(400).json({ error: 'LinkedIn URL must start with http:// or https://.' });
        return;
      }
      if (website && !isValidHttpUrl(website)) {
        res.status(400).json({ error: 'Company website must start with http:// or https://.' });
        return;
      }
      if (logoUrl && !isValidHttpUrl(logoUrl)) {
        res.status(400).json({ error: 'Company logo URL must start with http:// or https://.' });
        return;
      }

      if (isPlainString(name, 100) && name.trim().length >= 2) {
        await store.updateUser(req.user!.id, { name: sanitizeString(name, 100) });
      }

      const recProfile = await store.upsertRecruiterProfile(req.user!.id, {
        title: sanitizeString(title, 120),
        phone: sanitizeString(phone, 40),
        department: sanitizeString(department, 100),
        linkedinUrl: sanitizeString(linkedinUrl, 300),
      });

      let company = await store.getCompanyById(recProfile.companyId);
      if (company) {
        const cleanName = sanitizeString(companyName, 120) || company.name;
        const initials =
          cleanName
            .split(/\s+/)
            .slice(0, 2)
            .map((w) => w[0]?.toUpperCase() || '')
            .join('') || company.logoInitials;
        company = await store.updateCompany(company.id, {
          name: cleanName,
          industry: sanitizeString(industry, 100) || company.industry,
          size: sanitizeString(size, 60) || company.size,
          headquarters: sanitizeString(headquarters, 120) || company.headquarters,
          website: sanitizeString(website, 300),
          logoUrl: sanitizeString(logoUrl, 500),
          description: sanitizeString(description, 2000),
          logoInitials: initials,
        });
      }

      const user = await store.getUserById(req.user!.id);
      res.json({
        user: user ? store.sanitizeUser(user) : null,
        recruiterProfile: recProfile,
        company,
      });
    } catch (err) {
      console.error('[Recruiter Profile Update Error]', err);
      res.status(500).json({ error: 'Unable to update recruiter profile.' });
    }
  }
);

function removeOldResumeFile(filename?: string): void {
  if (!filename || filename.startsWith('sample_')) return;
  const safePath = resolveSafeResumePath(filename);
  if (safePath && fs.existsSync(safePath)) {
    fs.unlinkSync(safePath);
  }
}

export const resumeDownloadHandler = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const filename = String(req.params.filename || '');
    const safePath = resolveSafeResumePath(filename);
    if (!safePath || !fs.existsSync(safePath)) {
      res.status(404).json({ error: 'Resume file not found.' });
      return;
    }

    const viewer = req.user!;
    let authorized = viewer.role === 'admin' || viewer.role === 'super_admin';

    if (!authorized && viewer.role === 'student') {
      const profile = await store.getStudentProfile(viewer.id);
      if (profile?.resume?.filename === path.basename(safePath)) {
        authorized = true;
      }
    }

    if (!authorized && viewer.role === 'recruiter') {
      const apps = await store.getApplications();
      const base = path.basename(safePath);
      const matchingApp = apps.find(
        (a) => a.recruiterId === viewer.id && a.resumeSnapshot?.filename === base
      );
      if (matchingApp) {
        authorized = true;
      } else {
        const applicantIds = new Set(
          apps.filter((a) => a.recruiterId === viewer.id).map((a) => a.studentId)
        );
        for (const sid of applicantIds) {
          const sp = await store.getStudentProfile(sid);
          if (sp?.resume?.filename === base) {
            authorized = true;
            break;
          }
        }
      }
    }

    if (!authorized) {
      res.status(403).json({ error: 'Unauthorized to download this resume.' });
      return;
    }

    res.download(safePath, path.basename(safePath));
  } catch (err) {
    console.error('[Resume Download Error]', err);
    res.status(500).json({ error: 'Unable to download resume.' });
  }
};

export default router;
