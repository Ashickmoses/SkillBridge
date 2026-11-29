import bcrypt from 'bcryptjs';
import { Router } from 'express';
import {
  authenticateRequired,
  signAccessToken,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { store } from '../db/store.ts';
import {
  isPlainString,
  isValidEmail,
  isValidHttpUrl,
  isValidPassword,
  normalizeEmail,
  sanitizeString,
} from '../utils/validation.ts';

const router = Router();

router.post('/register', async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role,
      companyName,
      companyIndustry,
      companyHeadquarters,
      companyWebsite,
    } = req.body ?? {};

    if (!isPlainString(name, 100) || name.trim().length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (!isValidPassword(password)) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters long.' });
      return;
    }
    if (role === 'admin' || role === 'super_admin') {
      res.status(403).json({
        error: 'Public registration is not permitted for administrator accounts.',
      });
      return;
    }
    if (role !== 'student' && role !== 'recruiter') {
      res.status(400).json({ error: 'Registration role must be student or recruiter.' });
      return;
    }

    const normalizedEmail = normalizeEmail(email);
    const existing = await store.getUserByEmail(normalizedEmail);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    if (role === 'recruiter') {
      if (!isPlainString(companyName, 120) || companyName.trim().length < 2) {
        res.status(400).json({ error: 'Company name is required for recruiter accounts.' });
        return;
      }
      if (companyWebsite && !isValidHttpUrl(companyWebsite)) {
        res.status(400).json({ error: 'Company website must start with http:// or https://.' });
        return;
      }
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const userId = store.newId('usr');
    const createdUser = await store.createUser({
      id: userId,
      name: sanitizeString(name, 100),
      email: normalizedEmail,
      passwordHash,
      role,
      status: 'active',
      verified: role === 'student',
      isSample: false,
      preferences: {
        emailNotifications: true,
        applicationUpdates: true,
        jobRecommendations: role === 'student',
        profileVisible: true,
      },
      createdAt: new Date().toISOString(),
    });

    if (role === 'student') {
      await store.upsertStudentProfile(createdUser.id, {
        headline: 'University Student · Open to Opportunities',
        skills: [],
        preferredRoles: [],
        education: [],
        experience: [],
      });
      await store.createNotification({
        userId: createdUser.id,
        title: 'Welcome to SkillBridge',
        message: 'Complete your profile and upload your resume to unlock tailored job matches.',
        type: 'system',
        link: '/student/profile',
      });
    } else {
      const cleanCompany = sanitizeString(companyName, 120);
      const initials =
        cleanCompany
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || '')
          .join('') || 'CO';
      const company = await store.createCompany({
        id: store.newId('cmp'),
        name: cleanCompany,
        industry: sanitizeString(companyIndustry, 80) || 'Technology',
        size: '50–200 employees',
        headquarters: sanitizeString(companyHeadquarters, 100) || 'Remote',
        website: sanitizeString(companyWebsite, 200),
        description: `${cleanCompany} is hiring emerging talent on SkillBridge.`,
        logoInitials: initials,
        verified: false,
        isSample: false,
        createdAt: new Date().toISOString(),
      });
      await store.upsertRecruiterProfile(createdUser.id, {
        companyId: company.id,
        title: 'Talent Acquisition Lead',
        department: 'Recruiting',
      });
      await store.createNotification({
        userId: createdUser.id,
        title: 'Recruiter Workspace Ready',
        message: 'You can now post job opportunities and review incoming candidate applications.',
        type: 'system',
        link: '/recruiter/post-job',
      });
    }

    const token = signAccessToken({
      sub: createdUser.id,
      role: createdUser.role,
      email: createdUser.email,
    });

    res.status(201).json({
      token,
      user: store.sanitizeUser(createdUser),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};
    if (!isValidEmail(email) || !isPlainString(password, 128) || !password) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }

    const normalizedEmail = normalizeEmail(email);
    const user = await store.getUserByEmail(normalizedEmail);

    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (user.status === 'suspended') {
      res.status(403).json({ error: 'Your account has been suspended. Contact administrator.' });
      return;
    }

    if (!user.passwordHash || user.passwordHash === 'SAMPLE_LOGIN_ONLY') {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signAccessToken({
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    res.json({
      token,
      user: store.sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', authenticateRequired, (_req, res) => {
  res.json({ message: 'Signed out successfully.' });
});

router.post('/demo', async (req, res) => {
  try {
    const { role } = req.body ?? {};
    if (role !== 'student' && role !== 'recruiter') {
      res.status(400).json({ error: 'Demo sign-in is available only for student or recruiter.' });
      return;
    }
    const targetEmail =
      role === 'student' ? 'arjun.mehta@campus.edu' : 'daniel.chen@veridiancloud.io';
    const user = await store.getUserByEmail(targetEmail);
    if (!user || user.status !== 'active') {
      res.status(404).json({ error: 'Sample account unavailable.' });
      return;
    }
    const token = signAccessToken({
      sub: user.id,
      role: user.role,
      email: user.email,
    });
    res.json({
      token,
      user: store.sanitizeUser(user),
    });
  } catch (err) {
    console.error('[Auth Demo Error]', err);
    res.status(500).json({ error: 'Unable to start demo session.' });
  }
});

router.get('/admin/status', async (_req, res) => {
  const admin = await store.getAdminOrSuperAdminUser();
  res.json({
    configured: Boolean(admin),
    database: store.isMongoConnected() ? 'mongodb' : 'local-persistent-store',
  });
});

router.get('/me', authenticateRequired, async (req: AuthenticatedRequest, res) => {
  const user = await store.getUserById(req.user!.id);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const notifications = await store.getNotificationsByUser(user.id);
  const unreadCount = notifications.filter((n) => !n.read).length;

  let studentProfile = null;
  let recruiterProfile = null;
  let company = null;

  if (user.role === 'student') {
    studentProfile = (await store.getStudentProfile(user.id)) || null;
  } else if (user.role === 'recruiter') {
    recruiterProfile = (await store.getRecruiterProfile(user.id)) || null;
    if (recruiterProfile?.companyId) {
      company = (await store.getCompanyById(recruiterProfile.companyId)) || null;
    }
  }

  res.json({
    user: store.sanitizeUser(user),
    studentProfile,
    recruiterProfile,
    company,
    unreadCount,
  });
});

router.patch('/password', authenticateRequired, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body ?? {};
    if (!isValidPassword(newPassword)) {
      res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
      return;
    }
    const user = await store.getUserById(req.user!.id);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    if (user.isSample) {
      res.status(400).json({ error: 'Sample preview accounts cannot change passwords.' });
      return;
    }
    if (!isPlainString(currentPassword, 128) || !user.passwordHash) {
      res.status(400).json({ error: 'Current password is required.' });
      return;
    }
    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    const nextHash = await bcrypt.hash(newPassword, 12);
    await store.updateUser(user.id, { passwordHash: nextHash });
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
