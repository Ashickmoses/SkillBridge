import bcrypt from 'bcryptjs';
import { Router } from 'express';
import type {
  AnalyticsSummary,
  Application,
  Job,
  ModerationStatus,
  PublicOverviewData,
  UserRole,
} from '../../src/types.ts';
import { store } from '../db/store.ts';
import {
  authenticateRequired,
  requireRole,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { isPlainString, isValidEmail, sanitizeString } from '../utils/validation.ts';

const router = Router();

const APPLICATION_STATUSES = ['Applied', 'Under Review', 'Shortlisted', 'Rejected', 'Selected'] as const;

function tallyCategoryApplications(
  apps: Application[],
  allJobs: Job[],
  categoryMap: Map<string, { jobs: number; applications: number }>
): void {
  for (const app of apps) {
    const job = allJobs.find((j) => j.id === app.jobId);
    if (job) {
      const entry = categoryMap.get(job.category) || { jobs: 0, applications: 0 };
      entry.applications += 1;
      categoryMap.set(job.category, entry);
    }
  }
}

type AdminUserMutationResult =
  | { ok: false; status: number; error: string }
  | { ok: true; target: NonNullable<Awaited<ReturnType<typeof store.getUserById>>> };

async function authorizeAdminUserMutation(
  targetId: string,
  actor: { id: string; role: UserRole },
  selfError: string
): Promise<AdminUserMutationResult> {
  if (targetId === actor.id) {
    return { ok: false, status: 400, error: selfError };
  }
  const target = await store.getUserById(targetId);
  if (!target) {
    return { ok: false, status: 404, error: 'User not found.' };
  }
  if (target.role === 'super_admin') {
    return { ok: false, status: 403, error: 'Super Admin accounts cannot be modified or deleted.' };
  }
  if (target.role === 'admin' && actor.role !== 'super_admin') {
    return { ok: false, status: 403, error: 'Only a Super Admin can manage administrator accounts.' };
  }
  return { ok: true, target };
}

router.get('/public/overview', async (_req, res) => {
  try {
    const [allUsers, companies, allJobs, allApps, studentProfiles] = await Promise.all([
      store.getUsers(),
      store.getCompanies(),
      store.getJobs(),
      store.getApplications(),
      store.getStudentProfiles(),
    ]);

    const liveStudents = allUsers.filter(
      (u) => !u.isSample && u.role === 'student' && u.status === 'active'
    );
    const liveRecruiters = allUsers.filter(
      (u) => !u.isSample && u.role === 'recruiter' && u.status === 'active'
    );
    const approvedActiveJobs = allJobs.filter(
      (j) => j.moderationStatus === 'approved' && j.lifecycleStatus === 'active'
    );
    const liveApprovedJobs = approvedActiveJobs.filter((j) => !j.isSample);
    const sampleApprovedJobs = approvedActiveJobs.filter((j) => j.isSample);

    const verifiedPlacements = allApps.filter((a) => !a.isSample && a.status === 'Selected');
    const placedStudentIds = new Set(verifiedPlacements.map((a) => a.studentId));

    const companyMap = new Map(companies.map((c) => [c.id, c]));
    const jobMap = new Map(allJobs.map((j) => [j.id, j]));
    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    const profileMap = new Map(studentProfiles.map((p) => [p.userId, p]));

    const verifiedPartners = companies
      .filter((c) => !c.isSample && c.verified)
      .map((c) => ({
        id: c.id,
        name: c.name,
        industry: c.industry,
        headquarters: c.headquarters,
        website: c.website,
        logoUrl: c.logoUrl,
        logoInitials: c.logoInitials,
        verified: c.verified,
        activeJobCount: approvedActiveJobs.filter((j) => j.companyId === c.id).length,
      }))
      .sort((a, b) => b.activeJobCount - a.activeJobCount || a.name.localeCompare(b.name));

    const stories = verifiedPlacements
      .map((app) => {
        const student = userMap.get(app.studentId);
        const profile = profileMap.get(app.studentId);
        const job = jobMap.get(app.jobId);
        const company = job ? companyMap.get(job.companyId) : undefined;
        if (
          !student ||
          !job ||
          !company ||
          !profile?.placementStory?.permissionGranted ||
          !profile.placementStory.quote.trim()
        ) {
          return null;
        }
        return {
          id: app.id,
          studentName: student.name,
          studentHeadline: profile.headline || 'SkillBridge Graduate',
          location: profile.location || job.location,
          companyName: company.name,
          companyLogoInitials: company.logoInitials,
          companyLogoUrl: company.logoUrl,
          jobTitle: job.title,
          quote: profile.placementStory.quote.trim(),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .slice(0, 6);

    const featuredJobs = [...approvedActiveJobs]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6)
      .map((job) => ({
        ...job,
        company: companyMap.get(job.companyId),
        applicantCount: allApps.filter((a) => a.jobId === job.id).length,
      }));

    const payload: PublicOverviewData = {
      stats: {
        totalStudents: liveStudents.length,
        activeRecruiters: liveRecruiters.length,
        availableJobs: approvedActiveJobs.length,
        placedStudents: placedStudentIds.size,
        liveJobs: liveApprovedJobs.length,
        sampleJobs: sampleApprovedJobs.length,
      },
      partners: verifiedPartners,
      placements: {
        verifiedCount: placedStudentIds.size,
        stories,
      },
      featuredJobs,
    };

    res.json(payload);
  } catch (err) {
    console.error('[Public Overview Error]', err);
    res.status(500).json({ error: 'Unable to load public portal overview.' });
  }
});

router.get(
  '/saved-jobs',
  authenticateRequired,
  requireRole('student'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const saved = await store.getSavedJobsByStudent(req.user!.id);
      const items = [];
      for (const s of saved) {
        const job = await store.getJobById(s.jobId);
        if (job && job.moderationStatus === 'approved') {
          const company = await store.getCompanyById(job.companyId);
          items.push({
            ...s,
            job: { ...job, company, isSaved: true },
          });
        }
      }
      res.json({ items });
    } catch (err) {
      console.error('[Saved Jobs Error]', err);
      res.status(500).json({ error: 'Unable to fetch saved jobs.' });
    }
  }
);

router.post(
  '/saved-jobs/:jobId',
  authenticateRequired,
  requireRole('student'),
  async (req: AuthenticatedRequest, res) => {
    const job = await store.getJobById(String(req.params.jobId));
    if (!job) {
      res.status(404).json({ error: 'Job not found.' });
      return;
    }
    const result = await store.toggleSavedJob(req.user!.id, job.id);
    res.json(result);
  }
);

router.delete(
  '/saved-jobs/:jobId',
  authenticateRequired,
  requireRole('student'),
  async (req: AuthenticatedRequest, res) => {
    const removed = await store.removeSavedJob(req.user!.id, String(req.params.jobId));
    res.json({ removed });
  }
);

router.get('/notifications', authenticateRequired, async (req: AuthenticatedRequest, res) => {
  const items = await store.getNotificationsByUser(req.user!.id);
  res.json({ items });
});

router.patch(
  '/notifications/:id/read',
  authenticateRequired,
  async (req: AuthenticatedRequest, res) => {
    const ok = await store.markNotificationRead(String(req.params.id), req.user!.id);
    res.json({ ok });
  }
);

router.patch(
  '/notifications/read-all',
  authenticateRequired,
  async (req: AuthenticatedRequest, res) => {
    await store.markAllNotificationsRead(req.user!.id);
    res.json({ ok: true });
  }
);

router.put('/settings/preferences', authenticateRequired, async (req: AuthenticatedRequest, res) => {
  const user = await store.getUserById(req.user!.id);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const prefs = req.body?.preferences ?? {};
  const updated = await store.updateUser(user.id, {
    preferences: {
      emailNotifications: Boolean(prefs.emailNotifications),
      applicationUpdates: Boolean(prefs.applicationUpdates),
      jobRecommendations: Boolean(prefs.jobRecommendations),
      profileVisible: Boolean(prefs.profileVisible),
    },
  });
  res.json({ user: updated ? store.sanitizeUser(updated) : null });
});

router.get('/analytics/dashboard', authenticateRequired, async (req: AuthenticatedRequest, res) => {
  try {
    const role = req.user!.role;
    const allUsers = await store.getUsers();
    const allJobs = await store.getJobs();
    const allApps = await store.getApplications();
    const companies = await store.getCompanies();
    const companyMap = new Map(companies.map((c) => [c.id, c]));

    const sampleJobs = allJobs.filter((j) => j.isSample).length;
    const liveJobs = allJobs.filter((j) => !j.isSample).length;
    const sampleUsers = allUsers.filter((u) => u.isSample).length;
    const liveUsers = allUsers.filter((u) => !u.isSample).length;
    const sampleApplications = allApps.filter((a) => a.isSample).length;
    const liveApplications = allApps.filter((a) => !a.isSample).length;

    const categoryMap = new Map<string, { jobs: number; applications: number }>();
    for (const j of allJobs.filter((j) => j.moderationStatus === 'approved')) {
      const entry = categoryMap.get(j.category) || { jobs: 0, applications: 0 };
      entry.jobs += 1;
      categoryMap.set(j.category, entry);
    }

    const isSampleDisclosure =
      'Metrics combine active user activity with clearly labeled pre-loaded sample catalog records for capstone evaluation.';

    if (role === 'student') {
      const myApps = allApps.filter((a) => a.studentId === req.user!.id);
      const saved = await store.getSavedJobsByStudent(req.user!.id);
      const profile = await store.getStudentProfile(req.user!.id);
      const openJobs = allJobs.filter(
        (j) => j.moderationStatus === 'approved' && j.lifecycleStatus === 'active'
      );

      tallyCategoryApplications(myApps, allJobs, categoryMap);

      const statusBreakdown = APPLICATION_STATUSES.map((s) => ({
        label: s,
        count: myApps.filter((a) => a.status === s).length,
      }));

      const summary: AnalyticsSummary = {
        role,
        isSampleDisclosure,
        kpis: [
          {
            label: 'Total Applications',
            value: myApps.length,
            subtext: `${myApps.filter((a) => a.status === 'Shortlisted' || a.status === 'Selected').length} progressed`,
          },
          {
            label: 'Saved Opportunities',
            value: saved.length,
            subtext: 'Bookmarked roles',
          },
          {
            label: 'Open Opportunities',
            value: openJobs.length,
            subtext: `${sampleJobs} sample · ${liveJobs} live`,
          },
          {
            label: 'Profile Completion',
            value: profile?.completionPercentage ?? 0,
            suffix: '%',
            subtext: profile?.resume ? 'Resume attached' : 'Resume missing',
          },
        ],
        statusBreakdown,
        categoryBreakdown: Array.from(categoryMap.entries()).map(([category, v]) => ({
          category,
          ...v,
        })),
        sampleVsLive: {
          sampleJobs,
          liveJobs,
          sampleUsers,
          liveUsers,
          sampleApplications,
          liveApplications,
        },
        recentActivities: myApps.slice(0, 6).map((a) => {
          const j = allJobs.find((x) => x.id === a.jobId);
          const comp = j ? companyMap.get(j.companyId) : undefined;
          return {
            id: a.id,
            title: `${a.status} · ${j?.title || 'Role'}`,
            detail: comp?.name || 'Employer',
            timestamp: a.updatedAt,
            isSample: a.isSample,
          };
        }),
      };
      res.json(summary);
      return;
    }

    if (role === 'recruiter') {
      const myJobs = allJobs.filter((j) => j.recruiterId === req.user!.id);
      const myApps = allApps.filter((a) => a.recruiterId === req.user!.id);

      tallyCategoryApplications(myApps, allJobs, categoryMap);

      const summary: AnalyticsSummary = {
        role,
        isSampleDisclosure,
        kpis: [
          {
            label: 'Posted Listings',
            value: myJobs.length,
            subtext: `${myJobs.filter((j) => j.lifecycleStatus === 'active').length} active`,
          },
          {
            label: 'Total Applicants',
            value: myApps.length,
            subtext: `${myApps.filter((a) => a.status === 'Applied').length} awaiting review`,
          },
          {
            label: 'Shortlisted / Selected',
            value: myApps.filter((a) => a.status === 'Shortlisted' || a.status === 'Selected').length,
            subtext: 'Candidate pipeline',
          },
          {
            label: 'Pending Moderation',
            value: myJobs.filter((j) => j.moderationStatus === 'pending').length,
            subtext: 'Awaiting admin approval',
          },
        ],
        statusBreakdown: APPLICATION_STATUSES.map((s) => ({
          label: s,
          count: myApps.filter((a) => a.status === s).length,
        })),
        categoryBreakdown: Array.from(categoryMap.entries()).map(([category, v]) => ({
          category,
          ...v,
        })),
        sampleVsLive: {
          sampleJobs,
          liveJobs,
          sampleUsers,
          liveUsers,
          sampleApplications,
          liveApplications,
        },
        recentActivities: myApps.slice(0, 6).map((a) => {
          const j = allJobs.find((x) => x.id === a.jobId);
          const student = allUsers.find((u) => u.id === a.studentId);
          return {
            id: a.id,
            title: `${student?.name || 'Candidate'} · ${a.status}`,
            detail: j?.title || 'Job Listing',
            timestamp: a.updatedAt,
            isSample: a.isSample,
          };
        }),
      };
      res.json(summary);
      return;
    }

    tallyCategoryApplications(allApps, allJobs, categoryMap);

    const students = allUsers.filter((u) => u.role === 'student');
    const recruiters = allUsers.filter((u) => u.role === 'recruiter');
    const pendingJobsCount = allJobs.filter((j) => j.moderationStatus === 'pending').length;
    const approvedJobsCount = allJobs.filter((j) => j.moderationStatus === 'approved').length;

    const activityItems = [
      ...allUsers.map((u) => ({
        id: `usr_${u.id}`,
        title: `New ${u.role === 'super_admin' ? 'super admin' : u.role} registered · ${u.name}`,
        detail: u.email,
        timestamp: u.createdAt,
        isSample: u.isSample,
      })),
      ...allJobs.map((j) => ({
        id: `job_${j.id}`,
        title: `Job ${j.moderationStatus} · ${j.title}`,
        detail: companyMap.get(j.companyId)?.name || 'Employer',
        timestamp: j.updatedAt,
        isSample: j.isSample,
      })),
      ...allApps.map((a) => {
        const j = allJobs.find((x) => x.id === a.jobId);
        const student = allUsers.find((u) => u.id === a.studentId);
        return {
          id: `app_${a.id}`,
          title: `Application ${a.status} · ${student?.name || 'Candidate'}`,
          detail: j?.title || 'Job Listing',
          timestamp: a.updatedAt,
          isSample: a.isSample,
        };
      }),
    ]
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 8);

    const summary: AnalyticsSummary = {
      role,
      isSampleDisclosure,
      kpis: [
        {
          label: 'Total Registered Students',
          value: students.length,
          subtext: `${students.filter((s) => !s.isSample).length} live · ${students.filter((s) => s.isSample).length} sample`,
        },
        {
          label: 'Total Registered Recruiters',
          value: recruiters.length,
          subtext: `${recruiters.filter((r) => r.verified).length} verified · ${companies.length} employers`,
        },
        {
          label: 'Total Jobs',
          value: allJobs.length,
          subtext: `${approvedJobsCount} approved · ${allJobs.filter((j) => j.lifecycleStatus === 'active').length} active`,
        },
        {
          label: 'Pending Job Approvals',
          value: pendingJobsCount,
          subtext: pendingJobsCount > 0 ? 'Requires moderation review' : 'Queue clear',
        },
        {
          label: 'Total Applications',
          value: allApps.length,
          subtext: `${liveApplications} live · ${sampleApplications} sample`,
        },
      ],
      statusBreakdown: APPLICATION_STATUSES.map((s) => ({
        label: s,
        count: allApps.filter((a) => a.status === s).length,
      })),
      categoryBreakdown: Array.from(categoryMap.entries()).map(([category, v]) => ({
        category,
        ...v,
      })),
      sampleVsLive: {
        sampleJobs,
        liveJobs,
        sampleUsers,
        liveUsers,
        sampleApplications,
        liveApplications,
      },
      recentActivities: activityItems,
    };
    res.json(summary);
  } catch (err) {
    console.error('[Analytics Error]', err);
    res.status(500).json({ error: 'Unable to load analytics.' });
  }
});

router.post(
  '/admin/admins',
  authenticateRequired,
  requireRole('super_admin'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const { name, email, password } = req.body ?? {};
      if (!isPlainString(name, 100) || name.trim().length < 2) {
        res.status(400).json({ error: 'Administrator name must be at least 2 characters.' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Please provide a valid administrator email address.' });
        return;
      }
      if (!isPlainString(password, 128) || password.length < 8) {
        res.status(400).json({ error: 'Password must be at least 8 characters long.' });
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();
      const existing = await store.getUserByEmail(normalizedEmail);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const created = await store.createUser({
        id: store.newId('adm'),
        name: sanitizeString(name, 100),
        email: normalizedEmail,
        passwordHash,
        role: 'admin',
        status: 'active',
        verified: true,
        isSample: false,
        preferences: {
          emailNotifications: true,
          applicationUpdates: true,
          jobRecommendations: false,
          profileVisible: false,
        },
        createdAt: new Date().toISOString(),
      });

      await store.createNotification({
        userId: created.id,
        title: 'Administrator Access Provisioned',
        message: `Your administrator account was created by ${req.user!.email}.`,
        type: 'system',
        link: '/admin/dashboard',
      });

      res.status(201).json({ user: store.sanitizeUser(created) });
    } catch (err) {
      console.error('[Create Admin Error]', err);
      res.status(500).json({ error: 'Unable to create administrator account.' });
    }
  }
);

router.get(
  '/admin/users',
  authenticateRequired,
  requireRole('admin', 'super_admin'),
  async (req, res) => {
    const roleFilter = typeof req.query.role === 'string' ? req.query.role : 'all';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    let users = await store.getUsers();
    if (roleFilter !== 'all') {
      users = users.filter((u) => u.role === roleFilter);
    }
    if (q) {
      users = users.filter(
        (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
    }

    const enriched = await Promise.all(
      users.map(async (u) => {
        const safe = store.sanitizeUser(u);
        let companyName: string | undefined;
        if (u.role === 'recruiter') {
          const rp = await store.getRecruiterProfile(u.id);
          const comp = rp ? await store.getCompanyById(rp.companyId) : undefined;
          companyName = comp?.name;
        }
        return { ...safe, companyName };
      })
    );
    res.json({ items: enriched });
  }
);

router.patch(
  '/admin/users/:id',
  authenticateRequired,
  requireRole('admin', 'super_admin'),
  async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    const check = await authorizeAdminUserMutation(
      id,
      req.user!,
      'You cannot suspend your own administrator account.'
    );
    if (!check.ok) {
      res.status(check.status).json({ error: check.error });
      return;
    }

    const patch: Record<string, unknown> = {};
    if (req.body?.status === 'active' || req.body?.status === 'suspended') {
      patch.status = req.body.status;
    }
    if (typeof req.body?.verified === 'boolean') {
      patch.verified = req.body.verified;
      if (check.target.role === 'recruiter') {
        const rp = await store.getRecruiterProfile(check.target.id);
        if (rp) {
          await store.updateCompany(rp.companyId, { verified: req.body.verified });
        }
      }
    }
    const updated = await store.updateUser(id, patch);
    res.json({ user: updated ? store.sanitizeUser(updated) : null });
  }
);

router.delete(
  '/admin/users/:id',
  authenticateRequired,
  requireRole('admin', 'super_admin'),
  async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    const check = await authorizeAdminUserMutation(
      id,
      req.user!,
      'Cannot delete the active administrator account.'
    );
    if (!check.ok) {
      res.status(check.status).json({ error: check.error });
      return;
    }

    const ok = await store.deleteUser(id);
    if (!ok) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ deleted: true });
  }
);

router.get(
  '/admin/jobs',
  authenticateRequired,
  requireRole('admin', 'super_admin'),
  async (_req, res) => {
    const jobs = await store.getJobs();
    const companies = await store.getCompanies();
    const apps = await store.getApplications();
    const compMap = new Map(companies.map((c) => [c.id, c]));

    const items = jobs
      .map((j) => ({
        ...j,
        company: compMap.get(j.companyId),
        applicantCount: apps.filter((a) => a.jobId === j.id).length,
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    res.json({ items });
  }
);

router.patch(
  '/admin/jobs/:id/moderate',
  authenticateRequired,
  requireRole('admin', 'super_admin'),
  async (req, res) => {
    const job = await store.getJobById(String(req.params.id));
    if (!job) {
      res.status(404).json({ error: 'Job posting not found.' });
      return;
    }
    const status = req.body?.moderationStatus as ModerationStatus;
    if (!['approved', 'pending', 'rejected'].includes(status)) {
      res.status(400).json({ error: 'Invalid moderation status.' });
      return;
    }
    const note = sanitizeString(req.body?.note, 400);
    const updated = await store.updateJob(job.id, {
      moderationStatus: status,
      moderationNote: note || undefined,
    });

    await store.createNotification({
      userId: job.recruiterId,
      title: `Job Posting ${status === 'approved' ? 'Approved' : status === 'rejected' ? 'Rejected' : 'Moved to Review'}`,
      message: `${job.title} was marked ${status}${note ? `: ${note}` : '.'}`,
      type: 'moderation',
      link: '/recruiter/applicants',
    });

    res.json({ job: updated });
  }
);

router.get(
  '/admin/applications',
  authenticateRequired,
  requireRole('admin', 'super_admin'),
  async (_req, res) => {
    const apps = await store.getApplications();
    const jobs = await store.getJobs();
    const companies = await store.getCompanies();
    const users = await store.getUsers();
    const jobMap = new Map(jobs.map((j) => [j.id, j]));
    const compMap = new Map(companies.map((c) => [c.id, c]));
    const userMap = new Map(users.map((u) => [u.id, store.sanitizeUser(u)]));

    const items = apps
      .map((a) => {
        const job = jobMap.get(a.jobId);
        return {
          ...a,
          job,
          company: job ? compMap.get(job.companyId) : undefined,
          student: userMap.get(a.studentId),
        };
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    res.json({ items });
  }
);

export default router;
