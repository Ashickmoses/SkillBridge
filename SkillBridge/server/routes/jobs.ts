import { Router } from 'express';
import type { Job, JobType, WorkMode } from '../../src/types.ts';
import { store } from '../db/store.ts';
import {
  authenticateOptional,
  authenticateRequired,
  requireRole,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import {
  isPlainString,
  sanitizeString,
  sanitizeStringArray,
} from '../utils/validation.ts';

const router = Router();

async function hydrateJob(job: Job, viewerId?: string, viewerRole?: string): Promise<Job> {
  const company = await store.getCompanyById(job.companyId);
  const allApps = await store.getApplications();
  const applicantCount = allApps.filter((a) => a.jobId === job.id).length;

  let hasApplied = false;
  let isSaved = false;
  let skillMatchScore: number | undefined;
  let matchedSkills: string[] = [];

  if (viewerId && viewerRole === 'student') {
    hasApplied = allApps.some((a) => a.jobId === job.id && a.studentId === viewerId);
    const saved = await store.getSavedJobsByStudent(viewerId);
    isSaved = saved.some((s) => s.jobId === job.id);
    const profile = await store.getStudentProfile(viewerId);
    if (profile && profile.skills.length > 0 && job.skills.length > 0) {
      const studentSkillsLower = new Set(profile.skills.map((s) => s.toLowerCase()));
      matchedSkills = job.skills.filter((s) => studentSkillsLower.has(s.toLowerCase()));
      skillMatchScore = Math.round((matchedSkills.length / job.skills.length) * 100);
    }
  }

  return {
    ...job,
    company,
    applicantCount,
    hasApplied,
    isSaved,
    skillMatchScore,
    matchedSkills,
  };
}

router.get('/', authenticateOptional, async (req: AuthenticatedRequest, res) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const jobType = typeof req.query.jobType === 'string' ? req.query.jobType.trim() : '';
    const workMode = typeof req.query.workMode === 'string' ? req.query.workMode.trim() : '';
    const location = typeof req.query.location === 'string' ? req.query.location.trim().toLowerCase() : '';
    const minSalary = Number(req.query.minSalary) || 0;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 9));
    const sortBy = typeof req.query.sort === 'string' ? req.query.sort : 'newest';

    const allJobs = await store.getJobs();
    const companies = await store.getCompanies();
    const companyMap = new Map(companies.map((c) => [c.id, c]));

    let filtered = allJobs.filter(
      (j) => j.moderationStatus === 'approved' && j.lifecycleStatus === 'active'
    );

    if (q) {
      filtered = filtered.filter((j) => {
        const comp = companyMap.get(j.companyId);
        return (
          j.title.toLowerCase().includes(q) ||
          j.description.toLowerCase().includes(q) ||
          j.category.toLowerCase().includes(q) ||
          j.skills.some((s) => s.toLowerCase().includes(q)) ||
          (comp && comp.name.toLowerCase().includes(q))
        );
      });
    }
    if (category && category !== 'All') {
      filtered = filtered.filter((j) => j.category === category);
    }
    if (jobType && jobType !== 'All') {
      filtered = filtered.filter((j) => j.jobType === jobType);
    }
    if (workMode && workMode !== 'All') {
      filtered = filtered.filter((j) => j.workMode === workMode);
    }
    if (location) {
      filtered = filtered.filter((j) => j.location.toLowerCase().includes(location));
    }
    if (minSalary > 0) {
      filtered = filtered.filter((j) => j.salaryMax >= minSalary);
    }

    const hydrated = await Promise.all(
      filtered.map((j) => hydrateJob(j, req.user?.id, req.user?.role))
    );

    if (sortBy === 'salary') {
      hydrated.sort((a, b) => b.salaryMax - a.salaryMax);
    } else if (sortBy === 'match' && req.user?.role === 'student') {
      hydrated.sort((a, b) => (b.skillMatchScore ?? 0) - (a.skillMatchScore ?? 0));
    } else {
      hydrated.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    const total = hydrated.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const items = hydrated.slice(start, start + limit);

    const categories = Array.from(
      new Set(allJobs.filter((j) => j.moderationStatus === 'approved').map((j) => j.category))
    );

    res.json({
      items,
      total,
      page: safePage,
      limit,
      totalPages,
      categories,
    });
  } catch (err) {
    console.error('[Jobs List Error]', err);
    res.status(500).json({ error: 'Unable to fetch job listings.' });
  }
});

router.get(
  '/recommended',
  authenticateRequired,
  requireRole('student'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const allJobs = await store.getJobs();
      const activeApproved = allJobs.filter(
        (j) => j.moderationStatus === 'approved' && j.lifecycleStatus === 'active'
      );
      const hydrated = await Promise.all(
        activeApproved.map((j) => hydrateJob(j, req.user!.id, 'student'))
      );
      hydrated.sort((a, b) => (b.skillMatchScore ?? 0) - (a.skillMatchScore ?? 0));
      res.json({ items: hydrated.slice(0, 6) });
    } catch (err) {
      console.error('[Recommended Jobs Error]', err);
      res.status(500).json({ error: 'Unable to compute job recommendations.' });
    }
  }
);

router.get(
  '/mine',
  authenticateRequired,
  requireRole('recruiter'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const allJobs = await store.getJobs();
      const mine = allJobs.filter((j) => j.recruiterId === req.user!.id);
      const hydrated = await Promise.all(mine.map((j) => hydrateJob(j)));
      hydrated.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      res.json({ items: hydrated });
    } catch (err) {
      console.error('[Recruiter Jobs Error]', err);
      res.status(500).json({ error: 'Unable to load recruiter job listings.' });
    }
  }
);

router.get('/:id', authenticateOptional, async (req: AuthenticatedRequest, res) => {
  try {
    const job = await store.getJobById(String(req.params.id));
    if (!job) {
      res.status(404).json({ error: 'Opportunity not found.' });
      return;
    }
    const isOwnerOrAdmin =
      req.user?.role === 'admin' ||
      req.user?.role === 'super_admin' ||
      (req.user?.role === 'recruiter' && job.recruiterId === req.user.id);
    if (job.moderationStatus !== 'approved' && !isOwnerOrAdmin) {
      res.status(404).json({ error: 'Opportunity not currently available.' });
      return;
    }
    const hydrated = await hydrateJob(job, req.user?.id, req.user?.role);
    res.json({ job: hydrated });
  } catch (err) {
    console.error('[Job Detail Error]', err);
    res.status(500).json({ error: 'Unable to load job details.' });
  }
});

router.post(
  '/',
  authenticateRequired,
  requireRole('recruiter'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const {
        title,
        category,
        jobType,
        workMode,
        location,
        salaryMin,
        salaryMax,
        currency,
        salaryPeriod,
        experienceLevel,
        duration,
        description,
        responsibilities,
        requirements,
        skills,
        deadline,
      } = req.body ?? {};

      if (!isPlainString(title, 150) || title.trim().length < 3) {
        res.status(400).json({ error: 'Job title must be at least 3 characters.' });
        return;
      }
      if (!isPlainString(description, 6000) || description.trim().length < 20) {
        res.status(400).json({ error: 'Description must be at least 20 characters.' });
        return;
      }
      const allowedTypes: JobType[] = ['Full-time', 'Internship', 'Part-time', 'Contract'];
      const allowedModes: WorkMode[] = ['Remote', 'Hybrid', 'On-site'];
      if (!allowedTypes.includes(jobType)) {
        res.status(400).json({ error: 'Invalid job type.' });
        return;
      }
      if (!allowedModes.includes(workMode)) {
        res.status(400).json({ error: 'Invalid work mode.' });
        return;
      }

      const minSal = Number(salaryMin) || 0;
      const maxSal = Number(salaryMax) || minSal;
      if (minSal < 0 || maxSal < minSal) {
        res.status(400).json({ error: 'Salary range is invalid.' });
        return;
      }

      const recruiterProfile = await store.getRecruiterProfile(req.user!.id);
      if (!recruiterProfile) {
        res.status(400).json({ error: 'Recruiter company profile must exist before posting.' });
        return;
      }
      const company = await store.getCompanyById(recruiterProfile.companyId);
      const moderationStatus = company?.verified ? 'approved' : 'pending';

      const job = await store.createJob({
        id: store.newId('job'),
        recruiterId: req.user!.id,
        companyId: recruiterProfile.companyId,
        title: sanitizeString(title, 150),
        category: sanitizeString(category, 80) || 'Software Engineering',
        jobType,
        workMode,
        location: sanitizeString(location, 120) || 'Remote',
        salaryMin: minSal,
        salaryMax: maxSal,
        currency: sanitizeString(currency, 10) || 'INR',
        salaryPeriod: salaryPeriod === 'month' ? 'month' : 'year',
        experienceLevel: sanitizeString(experienceLevel, 80) || 'Fresher / 0–1 yrs',
        duration: sanitizeString(duration, 60) || undefined,
        description: sanitizeString(description, 6000),
        responsibilities: sanitizeStringArray(responsibilities, 15, 300),
        requirements: sanitizeStringArray(requirements, 15, 300),
        skills: sanitizeStringArray(skills, 20, 60),
        deadline:
          sanitizeString(deadline, 20) ||
          new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        moderationStatus,
        lifecycleStatus: 'active',
        isSample: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      const hydrated = await hydrateJob(job);
      res.status(201).json({ job: hydrated });
    } catch (err) {
      console.error('[Create Job Error]', err);
      res.status(500).json({ error: 'Failed to create job posting.' });
    }
  }
);

router.patch(
  '/:id',
  authenticateRequired,
  requireRole('recruiter', 'admin', 'super_admin'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const existing = await store.getJobById(String(req.params.id));
      if (!existing) {
        res.status(404).json({ error: 'Job posting not found.' });
        return;
      }
      if (req.user!.role === 'recruiter' && existing.recruiterId !== req.user!.id) {
        res.status(403).json({ error: 'You can only edit your own job postings.' });
        return;
      }

      const body = req.body ?? {};
      const patch: Partial<Job> = {};

      if (body.title !== undefined) {
        if (!isPlainString(body.title, 150) || body.title.trim().length < 3) {
          res.status(400).json({ error: 'Job title must be at least 3 characters.' });
          return;
        }
        patch.title = sanitizeString(body.title, 150);
      }
      if (body.category !== undefined) patch.category = sanitizeString(body.category, 80);
      if (body.jobType !== undefined && ['Full-time', 'Internship', 'Part-time', 'Contract'].includes(body.jobType)) {
        patch.jobType = body.jobType;
      }
      if (body.workMode !== undefined && ['Remote', 'Hybrid', 'On-site'].includes(body.workMode)) {
        patch.workMode = body.workMode;
      }
      if (body.location !== undefined) patch.location = sanitizeString(body.location, 120);
      if (body.salaryMin !== undefined) patch.salaryMin = Math.max(0, Number(body.salaryMin) || 0);
      if (body.salaryMax !== undefined) patch.salaryMax = Math.max(0, Number(body.salaryMax) || 0);
      if (body.currency !== undefined) patch.currency = sanitizeString(body.currency, 10);
      if (body.salaryPeriod !== undefined && ['year', 'month'].includes(body.salaryPeriod)) {
        patch.salaryPeriod = body.salaryPeriod;
      }
      if (body.experienceLevel !== undefined) patch.experienceLevel = sanitizeString(body.experienceLevel, 80);
      if (body.duration !== undefined) patch.duration = sanitizeString(body.duration, 60);
      if (body.description !== undefined) patch.description = sanitizeString(body.description, 6000);
      if (body.responsibilities !== undefined) patch.responsibilities = sanitizeStringArray(body.responsibilities, 15, 300);
      if (body.requirements !== undefined) patch.requirements = sanitizeStringArray(body.requirements, 15, 300);
      if (body.skills !== undefined) patch.skills = sanitizeStringArray(body.skills, 20, 60);
      if (body.deadline !== undefined) patch.deadline = sanitizeString(body.deadline, 20);
      if (body.lifecycleStatus !== undefined && ['active', 'expired'].includes(body.lifecycleStatus)) {
        patch.lifecycleStatus = body.lifecycleStatus;
      }

      const updated = await store.updateJob(existing.id, patch);
      res.json({ job: updated ? await hydrateJob(updated) : null });
    } catch (err) {
      console.error('[Update Job Error]', err);
      res.status(500).json({ error: 'Unable to update job posting.' });
    }
  }
);

router.delete(
  '/:id',
  authenticateRequired,
  requireRole('recruiter', 'admin', 'super_admin'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const existing = await store.getJobById(String(req.params.id));
      if (!existing) {
        res.status(404).json({ error: 'Job posting not found.' });
        return;
      }
      if (req.user!.role === 'recruiter' && existing.recruiterId !== req.user!.id) {
        res.status(403).json({ error: 'You can only delete your own job postings.' });
        return;
      }
      await store.deleteJob(existing.id);
      res.json({ deleted: true });
    } catch (err) {
      console.error('[Delete Job Error]', err);
      res.status(500).json({ error: 'Unable to delete job posting.' });
    }
  }
);

export default router;
