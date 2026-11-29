import { Router } from 'express';
import type { Application, ApplicationStatus } from '../../src/types.ts';
import { store } from '../db/store.ts';
import {
  authenticateRequired,
  requireRole,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { sanitizeString } from '../utils/validation.ts';

const router = Router();

const VALID_STATUSES: ApplicationStatus[] = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Rejected',
  'Selected',
];

async function hydrateApplication(app: Application): Promise<Application> {
  const job = await store.getJobById(app.jobId);
  const company = job ? await store.getCompanyById(job.companyId) : undefined;
  const studentUser = await store.getUserById(app.studentId);
  const studentProfile = await store.getStudentProfile(app.studentId);
  return {
    ...app,
    job,
    company,
    student: studentUser ? store.sanitizeUser(studentUser) : undefined,
    studentProfile,
  };
}

router.post(
  '/',
  authenticateRequired,
  requireRole('student'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const { jobId, coverNote } = req.body ?? {};
      if (typeof jobId !== 'string' || !jobId.trim()) {
        res.status(400).json({ error: 'Valid job ID is required.' });
        return;
      }

      const job = await store.getJobById(jobId.trim());
      if (!job || job.moderationStatus !== 'approved') {
        res.status(404).json({ error: 'Job opportunity not found.' });
        return;
      }
      if (job.lifecycleStatus !== 'active') {
        res.status(400).json({ error: 'This job posting is no longer accepting applications.' });
        return;
      }

      const duplicate = await store.findApplication(job.id, req.user!.id);
      if (duplicate) {
        res.status(409).json({ error: 'You have already applied to this opportunity.' });
        return;
      }

      const profile = await store.getStudentProfile(req.user!.id);
      const now = new Date().toISOString();

      const application = await store.createApplication({
        id: store.newId('app'),
        jobId: job.id,
        studentId: req.user!.id,
        recruiterId: job.recruiterId,
        status: 'Applied',
        coverNote: sanitizeString(coverNote, 2000),
        resumeSnapshot: profile?.resume || null,
        timeline: [
          {
            status: 'Applied',
            timestamp: now,
            note: profile?.resume
              ? `Submitted with resume (${profile.resume.originalName}).`
              : 'Application submitted via student profile.',
            updatedByRole: 'student',
          },
        ],
        isSample: false,
        createdAt: now,
        updatedAt: now,
      });

      await store.createNotification({
        userId: job.recruiterId,
        title: 'New Candidate Application',
        message: `${req.user!.name} applied for ${job.title}.`,
        type: 'application',
        link: '/recruiter/applicants',
      });

      res.status(201).json({ application: await hydrateApplication(application) });
    } catch (err) {
      console.error('[Apply Error]', err);
      res.status(500).json({ error: 'Unable to submit application.' });
    }
  }
);

router.get(
  '/me',
  authenticateRequired,
  requireRole('student'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const apps = await store.getApplications();
      const mine = apps.filter((a) => a.studentId === req.user!.id);
      const hydrated = await Promise.all(mine.map(hydrateApplication));
      hydrated.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      res.json({ items: hydrated });
    } catch (err) {
      console.error('[Student Applications Error]', err);
      res.status(500).json({ error: 'Unable to load applications.' });
    }
  }
);

router.get(
  '/recruiter',
  authenticateRequired,
  requireRole('recruiter'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const jobIdFilter = typeof req.query.jobId === 'string' ? req.query.jobId.trim() : '';
      const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : '';

      const apps = await store.getApplications();
      let mine = apps.filter((a) => a.recruiterId === req.user!.id);
      if (jobIdFilter && jobIdFilter !== 'All') {
        mine = mine.filter((a) => a.jobId === jobIdFilter);
      }
      if (statusFilter && statusFilter !== 'All') {
        mine = mine.filter((a) => a.status === statusFilter);
      }
      const hydrated = await Promise.all(mine.map(hydrateApplication));
      hydrated.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      res.json({ items: hydrated });
    } catch (err) {
      console.error('[Recruiter Applicants Error]', err);
      res.status(500).json({ error: 'Unable to load applicants.' });
    }
  }
);

router.patch(
  '/:id/status',
  authenticateRequired,
  requireRole('recruiter', 'admin', 'super_admin'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const app = await store.getApplicationById(String(req.params.id));
      if (!app) {
        res.status(404).json({ error: 'Application not found.' });
        return;
      }
      if (req.user!.role === 'recruiter' && app.recruiterId !== req.user!.id) {
        res.status(403).json({ error: 'You can only review applicants for your own jobs.' });
        return;
      }

      const { status, note } = req.body ?? {};
      if (!VALID_STATUSES.includes(status)) {
        res.status(400).json({ error: 'Invalid application status.' });
        return;
      }

      const cleanNote = sanitizeString(note, 500);
      const nextTimeline = [
        ...app.timeline,
        {
          status,
          timestamp: new Date().toISOString(),
          note: cleanNote || `Status updated to ${status}.`,
          updatedByRole: req.user!.role,
        },
      ];

      const updated = await store.updateApplication(app.id, {
        status,
        timeline: nextTimeline,
      });

      const job = await store.getJobById(app.jobId);
      const company = job ? await store.getCompanyById(job.companyId) : undefined;
      await store.createNotification({
        userId: app.studentId,
        title: `Application ${status}`,
        message: `${company?.name || 'Recruiter'} updated your application for ${job?.title || 'a role'} to ${status}.`,
        type: 'application',
        link: '/student/applications',
      });

      res.json({ application: updated ? await hydrateApplication(updated) : null });
    } catch (err) {
      console.error('[Update Application Status Error]', err);
      res.status(500).json({ error: 'Unable to update application status.' });
    }
  }
);

router.delete(
  '/:id',
  authenticateRequired,
  requireRole('student'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const app = await store.getApplicationById(String(req.params.id));
      if (!app) {
        res.status(404).json({ error: 'Application not found.' });
        return;
      }
      if (app.studentId !== req.user!.id) {
        res.status(403).json({ error: 'Unauthorized to withdraw this application.' });
        return;
      }
      if (app.status !== 'Applied') {
        res.status(400).json({
          error: 'Only applications still in Applied status can be withdrawn.',
        });
        return;
      }
      await store.deleteApplication(app.id);
      res.json({ withdrawn: true });
    } catch (err) {
      console.error('[Withdraw Application Error]', err);
      res.status(500).json({ error: 'Unable to withdraw application.' });
    }
  }
);

export default router;
