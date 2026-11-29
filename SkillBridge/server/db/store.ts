import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import fs from 'fs';
import mongoose from 'mongoose';
import path from 'path';
import type {
  Application,
  Company,
  Job,
  NotificationItem,
  RecruiterProfile,
  SafeUser,
  SavedJob,
  StudentProfile,
  UserRole,
} from '../../src/types.ts';
import {
  ApplicationModel,
  CompanyModel,
  JobModel,
  NotificationModel,
  RecruiterProfileModel,
  SavedJobModel,
  StudentProfileModel,
  UserModel,
} from '../models/schemas.ts';
import { calculateProfileCompletion, RESUMES_DIR } from '../utils/validation.ts';
import { connectMongo, isMongoConnected as isMongooseReady } from './connectMongo.ts';

export interface StoredUser extends SafeUser {
  passwordHash: string;
}

export interface DatabaseState {
  users: StoredUser[];
  studentProfiles: StudentProfile[];
  recruiterProfiles: RecruiterProfile[];
  companies: Company[];
  jobs: Job[];
  applications: Application[];
  savedJobs: SavedJob[];
  notifications: NotificationItem[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'skillbridge-store.json');

function ensureMinimalSamplePdf(filePath: string, title: string): number {
  if (fs.existsSync(filePath)) {
    return fs.statSync(filePath).size;
  }
  const escaped = title.replace(/[()\\]/g, '');
  const content = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length 165 >>
stream
BT
/F1 18 Tf
50 720 Td
(SkillBridge Sample Resume) Tj
/F1 12 Tf
0 -28 Td
(${escaped}) Tj
0 -20 Td
(Education: B.Tech Computer Science - GPA 8.9/10) Tj
0 -20 Td
(Skills: TypeScript, React, Node.js, MongoDB, Tailwind CSS) Tj
ET
endstream
endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000456 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
524
%%EOF
`;
  fs.writeFileSync(filePath, content, 'utf-8');
  return Buffer.byteLength(content, 'utf-8');
}

function createInitialSeedState(): DatabaseState {
  fs.mkdirSync(RESUMES_DIR, { recursive: true });
  const sampleResumePath = path.resolve(RESUMES_DIR, 'sample_arjun_resume.pdf');
  const sampleResumeSize = ensureMinimalSamplePdf(
    sampleResumePath,
    'Arjun Mehta - Full-Stack Engineering Candidate'
  );

  const sampleResume2Path = path.resolve(RESUMES_DIR, 'sample_priya_resume.pdf');
  const sampleResume2Size = ensureMinimalSamplePdf(
    sampleResume2Path,
    'Priya Nair - Data Science & ML Intern Candidate'
  );

  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();
  const daysAhead = (d: number) => new Date(now.getTime() + d * 86400000).toISOString().slice(0, 10);

  const studentId = 'usr_sample_student_1';
  const student2Id = 'usr_sample_student_2';
  const recruiter1Id = 'usr_sample_recruiter_1';
  const recruiter2Id = 'usr_sample_recruiter_2';

  const comp1Id = 'cmp_sample_1';
  const comp2Id = 'cmp_sample_2';
  const comp3Id = 'cmp_sample_3';

  const users: StoredUser[] = [
    {
      id: studentId,
      name: 'Arjun Mehta',
      email: 'arjun.mehta@campus.edu',
      passwordHash: '',
      role: 'student',
      status: 'active',
      verified: true,
      isSample: true,
      preferences: {
        emailNotifications: true,
        applicationUpdates: true,
        jobRecommendations: true,
        profileVisible: true,
      },
      createdAt: daysAgo(28),
    },
    {
      id: student2Id,
      name: 'Priya Nair',
      email: 'priya.nair@campus.edu',
      passwordHash: '',
      role: 'student',
      status: 'active',
      verified: true,
      isSample: true,
      preferences: {
        emailNotifications: true,
        applicationUpdates: true,
        jobRecommendations: true,
        profileVisible: true,
      },
      createdAt: daysAgo(21),
    },
    {
      id: recruiter1Id,
      name: 'Daniel Chen',
      email: 'daniel.chen@veridiancloud.io',
      passwordHash: '',
      role: 'recruiter',
      status: 'active',
      verified: true,
      isSample: true,
      preferences: {
        emailNotifications: true,
        applicationUpdates: true,
        jobRecommendations: false,
        profileVisible: true,
      },
      createdAt: daysAgo(35),
    },
    {
      id: recruiter2Id,
      name: 'Kavya Sharma',
      email: 'kavya.sharma@novapay.dev',
      passwordHash: '',
      role: 'recruiter',
      status: 'active',
      verified: true,
      isSample: true,
      preferences: {
        emailNotifications: true,
        applicationUpdates: true,
        jobRecommendations: false,
        profileVisible: true,
      },
      createdAt: daysAgo(30),
    },
  ];

  const companies: Company[] = [
    {
      id: comp1Id,
      name: 'Veridian Cloud Systems',
      industry: 'Cloud Infrastructure & DevTools',
      size: '250–500 employees',
      headquarters: 'Bengaluru, India',
      website: 'https://veridiancloud.example.com',
      description:
        'Veridian builds distributed observability and developer infrastructure used by engineering teams across Asia-Pacific.',
      logoInitials: 'VC',
      verified: true,
      isSample: true,
      createdAt: daysAgo(40),
    },
    {
      id: comp2Id,
      name: 'NovaPay Financial Tech',
      industry: 'FinTech & Payments',
      size: '500–1,000 employees',
      headquarters: 'Hyderabad, India',
      website: 'https://novapay.example.com',
      description:
        'API-first payment settlement rails, merchant treasury tooling, and fraud-prevention pipelines for digital commerce.',
      logoInitials: 'NP',
      verified: true,
      isSample: true,
      createdAt: daysAgo(34),
    },
    {
      id: comp3Id,
      name: 'Meridian Robotics Lab',
      industry: 'Robotics & Applied AI',
      size: '50–150 employees',
      headquarters: 'Pune, India',
      website: 'https://meridianrobotics.example.com',
      description:
        'Autonomous warehouse perception systems, edge computer vision models, and fleet orchestration software.',
      logoInitials: 'MR',
      verified: true,
      isSample: true,
      createdAt: daysAgo(25),
    },
  ];

  const recruiterProfiles: RecruiterProfile[] = [
    {
      id: 'rec_prof_1',
      userId: recruiter1Id,
      companyId: comp1Id,
      title: 'University Recruiting Lead',
      phone: '+91 98450 22109',
      department: 'Engineering Talent',
      linkedinUrl: 'https://linkedin.com',
      updatedAt: daysAgo(12),
    },
    {
      id: 'rec_prof_2',
      userId: recruiter2Id,
      companyId: comp2Id,
      title: 'Senior Technical Recruiter',
      phone: '+91 98201 44120',
      department: 'Early Careers & Campus',
      linkedinUrl: 'https://linkedin.com',
      updatedAt: daysAgo(10),
    },
  ];

  const arjunBase = {
    headline: 'Final-Year B.Tech CS Student · Full-Stack TypeScript & Cloud Systems',
    bio: 'Building resilient web applications and REST APIs with React, Node.js, TypeScript, and MongoDB. Seeking entry-level software engineering roles or product engineering internships.',
    phone: '+91 98112 77890',
    location: 'Bengaluru, India',
    skills: ['TypeScript', 'React', 'Node.js', 'Express', 'MongoDB', 'Tailwind CSS', 'Docker', 'SQL'],
    preferredRoles: ['Software Engineer', 'Full-Stack Developer', 'Frontend Engineer'],
    education: [
      {
        id: 'edu_1',
        institution: 'National Institute of Technology Karnataka',
        degree: 'B.Tech',
        fieldOfStudy: 'Computer Science & Engineering',
        startYear: '2023',
        endYear: '2027',
        gpa: '8.9 / 10',
      },
    ],
    experience: [
      {
        id: 'exp_1',
        title: 'Software Engineering Intern',
        company: 'ClearGrid Analytics',
        location: 'Remote',
        startDate: 'May 2026',
        endDate: 'Jul 2026',
        current: false,
        description:
          'Built reusable React dashboard tables, optimized Express pagination queries by 38%, and implemented JWT role guards.',
      },
    ],
    portfolioUrl: 'https://arjunmehta.example.dev',
    githubUrl: 'https://github.com',
    linkedinUrl: 'https://linkedin.com',
    resume: {
      filename: 'sample_arjun_resume.pdf',
      originalName: 'Arjun_Mehta_Resume_2026.pdf',
      mimeType: 'application/pdf',
      sizeBytes: sampleResumeSize,
      uploadedAt: daysAgo(6),
    },
  };

  const priyaBase = {
    headline: 'M.Sc Data Science Candidate · Python, Machine Learning & Analytics',
    bio: 'Focused on applied ML pipelines, SQL analytics, and interpretable forecasting models for fintech and supply-chain operations.',
    phone: '+91 97401 33412',
    location: 'Hyderabad, India',
    skills: ['Python', 'SQL', 'PyTorch', 'Pandas', 'TypeScript', 'Data Visualization', 'FastAPI'],
    preferredRoles: ['Data Analyst', 'ML Engineer Intern', 'Backend Engineer'],
    education: [
      {
        id: 'edu_2',
        institution: 'IIIT Hyderabad',
        degree: 'M.Sc',
        fieldOfStudy: 'Data Science & Computing',
        startYear: '2025',
        endYear: '2027',
        gpa: '9.2 / 10',
      },
    ],
    experience: [
      {
        id: 'exp_2',
        title: 'Undergraduate Research Assistant',
        company: 'IIIT Applied AI Lab',
        location: 'Hyderabad, India',
        startDate: 'Jan 2026',
        endDate: 'Present',
        current: true,
        description: 'Evaluated time-series anomaly detection models on streaming telemetry datasets.',
      },
    ],
    githubUrl: 'https://github.com',
    resume: {
      filename: 'sample_priya_resume.pdf',
      originalName: 'Priya_Nair_CV.pdf',
      mimeType: 'application/pdf',
      sizeBytes: sampleResume2Size,
      uploadedAt: daysAgo(4),
    },
  };

  const studentProfiles: StudentProfile[] = [
    {
      id: 'stu_prof_1',
      userId: studentId,
      ...arjunBase,
      completionPercentage: calculateProfileCompletion(arjunBase),
      updatedAt: daysAgo(5),
    },
    {
      id: 'stu_prof_2',
      userId: student2Id,
      ...priyaBase,
      completionPercentage: calculateProfileCompletion(priyaBase),
      updatedAt: daysAgo(4),
    },
  ];

  const jobs: Job[] = [
    {
      id: 'job_sample_1',
      recruiterId: recruiter1Id,
      companyId: comp1Id,
      title: 'Associate Full-Stack Software Engineer',
      category: 'Software Engineering',
      jobType: 'Full-time',
      workMode: 'Hybrid',
      location: 'Bengaluru, India',
      salaryMin: 1200000,
      salaryMax: 1650000,
      currency: 'INR',
      salaryPeriod: 'year',
      experienceLevel: 'Fresher / 0–1 yrs',
      description:
        'Join the Core Console engineering team to build high-density observability dashboards, customer-facing APIs, and distributed tracing views.',
      responsibilities: [
        'Develop responsive TypeScript and React interfaces for real-time telemetry workflows.',
        'Design RESTful Express endpoints backed by MongoDB collections with proper indexing.',
        'Participate in code reviews, automated testing, and CI/CD deployments.',
      ],
      requirements: [
        'B.Tech / B.E. / MCA in Computer Science or equivalent project experience.',
        'Strong proficiency in React, TypeScript, Node.js, and REST API design.',
        'Familiarity with MongoDB, Docker, and Git workflows.',
      ],
      skills: ['TypeScript', 'React', 'Node.js', 'Express', 'MongoDB', 'Tailwind CSS'],
      deadline: daysAhead(28),
      moderationStatus: 'approved',
      lifecycleStatus: 'active',
      isSample: true,
      createdAt: daysAgo(12),
      updatedAt: daysAgo(12),
    },
    {
      id: 'job_sample_2',
      recruiterId: recruiter1Id,
      companyId: comp1Id,
      title: 'Frontend Engineering Intern (Summer Cohort)',
      category: 'Software Engineering',
      jobType: 'Internship',
      workMode: 'Remote',
      location: 'Remote (India)',
      salaryMin: 45000,
      salaryMax: 60000,
      currency: 'INR',
      salaryPeriod: 'month',
      experienceLevel: 'Student / Pre-final & Final Year',
      duration: '6 Months',
      description:
        'Work directly with senior UI engineers to craft accessible design system primitives, interactive charts, and fast client-side filtering experiences.',
      responsibilities: [
        'Ship production React + Tailwind CSS components with WCAG AA accessibility.',
        'Collaborate with product designers to translate Figma specifications into clean code.',
        'Write unit and integration checks for interactive form and table flows.',
      ],
      requirements: [
        'Currently enrolled in an undergraduate or graduate CS/Design degree.',
        'Solid grasp of React hooks, TypeScript, and modern CSS layout.',
      ],
      skills: ['React', 'TypeScript', 'Tailwind CSS', 'Figma', 'REST APIs'],
      deadline: daysAhead(21),
      moderationStatus: 'approved',
      lifecycleStatus: 'active',
      isSample: true,
      createdAt: daysAgo(9),
      updatedAt: daysAgo(9),
    },
    {
      id: 'job_sample_3',
      recruiterId: recruiter2Id,
      companyId: comp2Id,
      title: 'Backend Platform Engineer (Payments API)',
      category: 'Backend & Cloud',
      jobType: 'Full-time',
      workMode: 'On-site',
      location: 'Hyderabad, India',
      salaryMin: 1400000,
      salaryMax: 1900000,
      currency: 'INR',
      salaryPeriod: 'year',
      experienceLevel: 'Fresher / 0–2 yrs',
      description:
        'Build idempotent settlement services, webhook delivery workers, and ledger reconciliation APIs serving thousands of merchants.',
      responsibilities: [
        'Architect low-latency Node.js/Express microservices with strict input validation.',
        'Implement JWT/RBAC authorization layers and audit logging.',
        'Optimize MongoDB schemas and aggregation pipelines for settlement reporting.',
      ],
      requirements: [
        'Strong fundamentals in data structures, HTTP semantics, and security.',
        'Hands-on experience with Node.js, MongoDB or PostgreSQL, and Docker.',
      ],
      skills: ['Node.js', 'Express', 'MongoDB', 'Docker', 'JWT', 'SQL'],
      deadline: daysAhead(35),
      moderationStatus: 'approved',
      lifecycleStatus: 'active',
      isSample: true,
      createdAt: daysAgo(15),
      updatedAt: daysAgo(14),
    },
    {
      id: 'job_sample_4',
      recruiterId: recruiter2Id,
      companyId: comp2Id,
      title: 'Data Science & Risk Analytics Intern',
      category: 'Data & AI',
      jobType: 'Internship',
      workMode: 'Hybrid',
      location: 'Hyderabad, India',
      salaryMin: 40000,
      salaryMax: 55000,
      currency: 'INR',
      salaryPeriod: 'month',
      experienceLevel: 'Student / Recent Graduate',
      duration: '4–6 Months',
      description:
        'Partner with the Risk Intelligence group to evaluate anomaly detection signals and build cohort performance notebooks.',
      responsibilities: [
        'Clean and analyze transaction datasets using Python and SQL.',
        'Build precision/recall evaluation dashboards for risk scoring heuristics.',
      ],
      requirements: [
        'Strong command of Python, Pandas, and SQL joins/window functions.',
        'Coursework or projects in machine learning and statistics.',
      ],
      skills: ['Python', 'SQL', 'Pandas', 'PyTorch', 'Data Visualization'],
      deadline: daysAhead(18),
      moderationStatus: 'approved',
      lifecycleStatus: 'active',
      isSample: true,
      createdAt: daysAgo(7),
      updatedAt: daysAgo(7),
    },
    {
      id: 'job_sample_5',
      recruiterId: recruiter1Id,
      companyId: comp3Id,
      title: 'Product Design Intern (SaaS & Robotics UI)',
      category: 'Product & Design',
      jobType: 'Internship',
      workMode: 'Hybrid',
      location: 'Pune, India',
      salaryMin: 35000,
      salaryMax: 50000,
      currency: 'INR',
      salaryPeriod: 'month',
      experienceLevel: 'Student / Portfolio Required',
      duration: '6 Months',
      description:
        'Design fleet monitoring workflows, operator alert systems, and modular design tokens in Figma for warehouse automation.',
      responsibilities: [
        'Create wireframes, interactive prototypes, and component specs in Figma.',
        'Conduct usability critiques with engineering and field operations leads.',
      ],
      requirements: [
        'Portfolio showcasing web SaaS or dashboard UX case studies.',
        'Proficiency in Figma auto-layout and design systems.',
      ],
      skills: ['Figma', 'UI/UX Design', 'Prototyping', 'Design Systems', 'Tailwind CSS'],
      deadline: daysAhead(25),
      moderationStatus: 'approved',
      lifecycleStatus: 'active',
      isSample: true,
      createdAt: daysAgo(6),
      updatedAt: daysAgo(6),
    },
    {
      id: 'job_sample_6',
      recruiterId: recruiter1Id,
      companyId: comp1Id,
      title: 'Cloud & DevOps Junior Engineer',
      category: 'Backend & Cloud',
      jobType: 'Full-time',
      workMode: 'Remote',
      location: 'Remote (India)',
      salaryMin: 1050000,
      salaryMax: 1450000,
      currency: 'INR',
      salaryPeriod: 'year',
      experienceLevel: '0–1 yrs',
      description:
        'Maintain containerized build pipelines, GitHub Actions workflows, and infrastructure observability across staging and production clusters.',
      responsibilities: [
        'Author multi-stage Dockerfiles and automated GitHub Actions CI checks.',
        'Monitor service uptime, latency budgets, and log aggregation alerts.',
      ],
      requirements: [
        'Experience with Linux, Docker, GitHub Actions, and cloud deployment basics.',
      ],
      skills: ['Docker', 'GitHub Actions', 'Linux', 'Node.js', 'CI/CD'],
      deadline: daysAhead(30),
      moderationStatus: 'approved',
      lifecycleStatus: 'active',
      isSample: true,
      createdAt: daysAgo(5),
      updatedAt: daysAgo(5),
    },
    {
      id: 'job_sample_7',
      recruiterId: recruiter2Id,
      companyId: comp2Id,
      title: 'Application Security Analyst (Fresher)',
      category: 'Cybersecurity',
      jobType: 'Full-time',
      workMode: 'Hybrid',
      location: 'Bengaluru, India',
      salaryMin: 1100000,
      salaryMax: 1500000,
      currency: 'INR',
      salaryPeriod: 'year',
      experienceLevel: 'Fresher / 0–1 yrs',
      description:
        'Support secure code reviews, OWASP API vulnerability triage, and automated dependency auditing across our core web services.',
      responsibilities: [
        'Conduct threat modeling sessions and review pull requests for auth/access flaws.',
        'Maintain security headers, CSP policies, and secret scanning pipelines.',
      ],
      requirements: [
        'Understanding of OWASP Top 10, JWT security, and HTTP authentication.',
      ],
      skills: ['AppSec', 'JWT', 'Node.js', 'OWASP', 'Linux'],
      deadline: daysAhead(24),
      moderationStatus: 'approved',
      lifecycleStatus: 'active',
      isSample: true,
      createdAt: daysAgo(4),
      updatedAt: daysAgo(4),
    },
    {
      id: 'job_sample_8',
      recruiterId: recruiter1Id,
      companyId: comp3Id,
      title: 'Technical Documentation & Developer Advocacy Intern',
      category: 'Product & Design',
      jobType: 'Internship',
      workMode: 'Remote',
      location: 'Remote',
      salaryMin: 30000,
      salaryMax: 40000,
      currency: 'INR',
      salaryPeriod: 'month',
      experienceLevel: 'Student',
      duration: '3 Months',
      description:
        'Author clear REST API guides, sample starter apps, and architecture diagrams for external robotics SDK adopters.',
      responsibilities: [
        'Write concise developer tutorials and maintain OpenAPI reference examples.',
        'Build sample TypeScript demos validating SDK releases.',
      ],
      requirements: ['Strong technical writing and familiarity with Git and REST APIs.'],
      skills: ['TypeScript', 'REST APIs', 'Technical Writing', 'Git', 'Markdown'],
      deadline: daysAhead(16),
      moderationStatus: 'approved',
      lifecycleStatus: 'active',
      isSample: true,
      createdAt: daysAgo(3),
      updatedAt: daysAgo(3),
    },
    {
      id: 'job_sample_9',
      recruiterId: recruiter2Id,
      companyId: comp2Id,
      title: 'Junior QA Automation Engineer',
      category: 'Software Engineering',
      jobType: 'Contract',
      workMode: 'Remote',
      location: 'Remote (India)',
      salaryMin: 65000,
      salaryMax: 85000,
      currency: 'INR',
      salaryPeriod: 'month',
      experienceLevel: '0–1 yrs',
      duration: '6 Months Contract',
      description:
        'Build end-to-end Playwright test suites and API regression checks for merchant onboarding flows.',
      responsibilities: ['Automate browser verification flows and CI regression gates.'],
      requirements: ['Experience with TypeScript and automated browser testing.'],
      skills: ['TypeScript', 'Playwright', 'REST APIs', 'CI/CD'],
      deadline: daysAhead(19),
      moderationStatus: 'pending',
      lifecycleStatus: 'active',
      isSample: true,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
    },
    {
      id: 'job_sample_10',
      recruiterId: recruiter1Id,
      companyId: comp1Id,
      title: 'Campus Ambassador & Community Coordinator',
      category: 'Operations & Growth',
      jobType: 'Part-time',
      workMode: 'Remote',
      location: 'Pan-India Campuses',
      salaryMin: 20000,
      salaryMax: 28000,
      currency: 'INR',
      salaryPeriod: 'month',
      experienceLevel: 'Student',
      duration: '6 Months',
      description:
        'Coordinate technical workshops, hackathons, and developer community meetups across engineering campuses.',
      responsibilities: ['Organize campus tech talks and collect student developer feedback.'],
      requirements: ['Active involvement in college technical clubs or student chapters.'],
      skills: ['Community', 'Public Speaking', 'Event Planning'],
      deadline: daysAhead(20),
      moderationStatus: 'pending',
      lifecycleStatus: 'active',
      isSample: true,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
    },
  ];

  const applications: Application[] = [
    {
      id: 'app_sample_1',
      jobId: 'job_sample_1',
      studentId: studentId,
      recruiterId: recruiter1Id,
      status: 'Shortlisted',
      coverNote:
        'I recently built an observability dashboard in React and TypeScript and optimized Express pagination queries during my summer internship.',
      resumeSnapshot: arjunBase.resume,
      timeline: [
        {
          status: 'Applied',
          timestamp: daysAgo(8),
          note: 'Application submitted with resume.',
          updatedByRole: 'student',
        },
        {
          status: 'Under Review',
          timestamp: daysAgo(6),
          note: 'Recruiter reviewed portfolio and GitHub repositories.',
          updatedByRole: 'recruiter',
        },
        {
          status: 'Shortlisted',
          timestamp: daysAgo(3),
          note: 'Shortlisted for technical architecture round next week.',
          updatedByRole: 'recruiter',
        },
      ],
      isSample: true,
      createdAt: daysAgo(8),
      updatedAt: daysAgo(3),
    },
    {
      id: 'app_sample_2',
      jobId: 'job_sample_3',
      studentId: studentId,
      recruiterId: recruiter2Id,
      status: 'Under Review',
      coverNote:
        'Interested in backend payments engineering. Experienced with Node.js, MongoDB schemas, and JWT authentication.',
      resumeSnapshot: arjunBase.resume,
      timeline: [
        {
          status: 'Applied',
          timestamp: daysAgo(5),
          note: 'Application submitted with resume.',
          updatedByRole: 'student',
        },
        {
          status: 'Under Review',
          timestamp: daysAgo(2),
          note: 'Moved to engineering screening queue.',
          updatedByRole: 'recruiter',
        },
      ],
      isSample: true,
      createdAt: daysAgo(5),
      updatedAt: daysAgo(2),
    },
    {
      id: 'app_sample_3',
      jobId: 'job_sample_4',
      studentId: student2Id,
      recruiterId: recruiter2Id,
      status: 'Selected',
      coverNote:
        'My graduate research in streaming anomaly detection aligns directly with NovaPay risk scoring pipelines.',
      resumeSnapshot: priyaBase.resume,
      timeline: [
        {
          status: 'Applied',
          timestamp: daysAgo(12),
          note: 'Application submitted.',
          updatedByRole: 'student',
        },
        {
          status: 'Under Review',
          timestamp: daysAgo(10),
          note: 'Screened by Data Science lead.',
          updatedByRole: 'recruiter',
        },
        {
          status: 'Shortlisted',
          timestamp: daysAgo(7),
          note: 'Completed SQL & Python case study.',
          updatedByRole: 'recruiter',
        },
        {
          status: 'Selected',
          timestamp: daysAgo(2),
          note: 'Internship offer extended for Summer cohort.',
          updatedByRole: 'recruiter',
        },
      ],
      isSample: true,
      createdAt: daysAgo(12),
      updatedAt: daysAgo(2),
    },
    {
      id: 'app_sample_4',
      jobId: 'job_sample_2',
      studentId: student2Id,
      recruiterId: recruiter1Id,
      status: 'Applied',
      coverNote: 'Looking to strengthen my TypeScript and data visualization UI skills.',
      resumeSnapshot: priyaBase.resume,
      timeline: [
        {
          status: 'Applied',
          timestamp: daysAgo(2),
          note: 'Application submitted.',
          updatedByRole: 'student',
        },
      ],
      isSample: true,
      createdAt: daysAgo(2),
      updatedAt: daysAgo(2),
    },
  ];

  const savedJobs: SavedJob[] = [
    {
      id: 'sav_sample_1',
      studentId: studentId,
      jobId: 'job_sample_2',
      createdAt: daysAgo(4),
    },
    {
      id: 'sav_sample_2',
      studentId: studentId,
      jobId: 'job_sample_6',
      createdAt: daysAgo(2),
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'not_sample_1',
      userId: studentId,
      title: 'Application Shortlisted',
      message:
        'Veridian Cloud Systems shortlisted your application for Associate Full-Stack Software Engineer.',
      type: 'application',
      link: '/student/applications',
      read: false,
      createdAt: daysAgo(3),
    },
    {
      id: 'not_sample_2',
      userId: studentId,
      title: 'Application Under Review',
      message: 'NovaPay Financial Tech moved your Backend Platform Engineer application to Under Review.',
      type: 'application',
      link: '/student/applications',
      read: true,
      createdAt: daysAgo(2),
    },
    {
      id: 'not_sample_3',
      userId: recruiter1Id,
      title: 'New Internship Application',
      message: 'Priya Nair applied for Frontend Engineering Intern (Summer Cohort).',
      type: 'application',
      link: '/recruiter/applicants',
      read: false,
      createdAt: daysAgo(2),
    },
  ];

  return {
    users,
    studentProfiles,
    recruiterProfiles,
    companies,
    jobs,
    applications,
    savedJobs,
    notifications,
  };
}

function docToId<T extends Record<string, any>>(doc: T): T & { id: string } {
  const { _id, __v, ...rest } = doc;
  return {
    ...rest,
    id: _id ? String(_id) : rest.id,
  } as T & { id: string };
}

class DataStore {
  private state: DatabaseState;
  private mongoConnected = false;

  constructor() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.mkdirSync(RESUMES_DIR, { recursive: true });
    this.state = this.loadFromDisk();
  }

  async init(): Promise<void> {
    const result = await connectMongo({ fallbackOnError: true });
    if (result.connected) {
      this.mongoConnected = true;
      await this.seedMongoIfEmpty();
    } else {
      this.mongoConnected = false;
      console.warn(
        `[SkillBridge] Running with local persistent store fallback (${result.reason || 'MongoDB unavailable'}).`
      );
    }

    await this.ensureSuperAdminFromEnv();
  }

  private async ensureSuperAdminFromEnv(): Promise<void> {
    const name = process.env.SUPER_ADMIN_NAME?.trim();
    const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.SUPER_ADMIN_PASSWORD;
    if (!name || !email || !password || password.length < 8) return;

    const existingSuper = await this.getSuperAdminUser();
    if (existingSuper) return;

    const existingEmail = await this.getUserByEmail(email);
    if (existingEmail) return;

    const passwordHash = await bcrypt.hash(password, 12);
    await this.createUser({
      id: this.newId('usr_sadmin'),
      name,
      email,
      passwordHash,
      role: 'super_admin',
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
    console.log(`[SkillBridge] Initial Super Admin provisioned for ${email}.`);
  }

  private async seedMongoIfEmpty(): Promise<void> {
    const jobCount = await JobModel.countDocuments();
    if (jobCount > 0) return;

    const seed = createInitialSeedState();
    const userIdMap = new Map<string, mongoose.Types.ObjectId>();
    const companyIdMap = new Map<string, mongoose.Types.ObjectId>();
    const jobIdMap = new Map<string, mongoose.Types.ObjectId>();

    for (const u of seed.users) {
      const existing = await UserModel.findOne({ email: u.email.toLowerCase() }).lean();
      if (existing) {
        userIdMap.set(u.id, existing._id as mongoose.Types.ObjectId);
        continue;
      }
      const created = await UserModel.create({
        name: u.name,
        email: u.email,
        passwordHash: u.passwordHash || 'SAMPLE_LOGIN_ONLY',
        role: u.role,
        avatarUrl: u.avatarUrl,
        status: u.status,
        verified: u.verified,
        isSample: true,
        preferences: u.preferences,
      });
      userIdMap.set(u.id, created._id as mongoose.Types.ObjectId);
    }

    for (const c of seed.companies) {
      const created = await CompanyModel.create({
        name: c.name,
        industry: c.industry,
        size: c.size,
        headquarters: c.headquarters,
        website: c.website,
        description: c.description,
        logoInitials: c.logoInitials,
        verified: c.verified,
        isSample: true,
      });
      companyIdMap.set(c.id, created._id as mongoose.Types.ObjectId);
    }

    for (const sp of seed.studentProfiles) {
      const uid = userIdMap.get(sp.userId);
      if (uid) {
        await StudentProfileModel.create({ ...sp, userId: uid });
      }
    }

    for (const rp of seed.recruiterProfiles) {
      const uid = userIdMap.get(rp.userId);
      const cid = companyIdMap.get(rp.companyId);
      if (uid && cid) {
        await RecruiterProfileModel.create({ ...rp, userId: uid, companyId: cid });
      }
    }

    for (const j of seed.jobs) {
      const rid = userIdMap.get(j.recruiterId);
      const cid = companyIdMap.get(j.companyId);
      if (rid && cid) {
        const created = await JobModel.create({
          ...j,
          recruiterId: rid,
          companyId: cid,
        });
        jobIdMap.set(j.id, created._id as mongoose.Types.ObjectId);
      }
    }

    for (const a of seed.applications) {
      const jid = jobIdMap.get(a.jobId);
      const sid = userIdMap.get(a.studentId);
      const rid = userIdMap.get(a.recruiterId);
      if (jid && sid && rid) {
        await ApplicationModel.create({
          ...a,
          jobId: jid,
          studentId: sid,
          recruiterId: rid,
        });
      }
    }

    for (const s of seed.savedJobs) {
      const jid = jobIdMap.get(s.jobId);
      const sid = userIdMap.get(s.studentId);
      if (jid && sid) {
        await SavedJobModel.create({ studentId: sid, jobId: jid });
      }
    }

    for (const n of seed.notifications) {
      const uid = userIdMap.get(n.userId);
      if (uid) {
        await NotificationModel.create({ ...n, userId: uid });
      }
    }
    console.log('[SkillBridge] Initialized MongoDB sample catalog.');
  }

  isMongoConnected(): boolean {
    return this.mongoConnected && isMongooseReady();
  }

  private loadFromDisk(): DatabaseState {
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as DatabaseState;
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.jobs)) {
          ensureMinimalSamplePdf(
            path.resolve(RESUMES_DIR, 'sample_arjun_resume.pdf'),
            'Arjun Mehta - Full-Stack Engineering Candidate'
          );
          ensureMinimalSamplePdf(
            path.resolve(RESUMES_DIR, 'sample_priya_resume.pdf'),
            'Priya Nair - Data Science & ML Intern Candidate'
          );
          return parsed;
        }
      } catch {
      }
    }
    const seed = createInitialSeedState();
    this.persist(seed);
    return seed;
  }

  private persist(nextState?: DatabaseState): void {
    const target = nextState || this.state;
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(target, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
  }

  newId(prefix: string): string {
    if (this.mongoConnected) {
      return new mongoose.Types.ObjectId().toString();
    }
    return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
  }

  sanitizeUser(u: StoredUser): SafeUser {
    const { passwordHash: _pw, ...safe } = u;
    return safe;
  }

  async getUsers(): Promise<StoredUser[]> {
    if (this.mongoConnected) {
      const docs = await UserModel.find().lean();
      return docs.map((d: any) => ({
        ...docToId(d),
        createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
      })) as StoredUser[];
    }
    return this.state.users;
  }

  async getUserById(id: string): Promise<StoredUser | undefined> {
    if (this.mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(id)) return undefined;
      const d: any = await UserModel.findById(id).lean();
      if (!d) return undefined;
      return {
        ...docToId(d),
        createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
      } as StoredUser;
    }
    return this.state.users.find((u) => u.id === id);
  }

  async getUserByEmail(email: string): Promise<StoredUser | undefined> {
    const lower = email.trim().toLowerCase();
    if (this.mongoConnected) {
      const d: any = await UserModel.findOne({ email: lower }).lean();
      if (!d) return undefined;
      return {
        ...docToId(d),
        createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
      } as StoredUser;
    }
    return this.state.users.find((u) => u.email.toLowerCase() === lower);
  }

  async getSuperAdminUser(): Promise<StoredUser | undefined> {
    if (this.mongoConnected) {
      const d: any = await UserModel.findOne({ role: 'super_admin' }).lean();
      if (!d) return undefined;
      return {
        ...docToId(d),
        createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
      } as StoredUser;
    }
    return this.state.users.find((u) => u.role === 'super_admin');
  }

  async getAdminOrSuperAdminUser(): Promise<StoredUser | undefined> {
    if (this.mongoConnected) {
      const d: any = await UserModel.findOne({ role: { $in: ['super_admin', 'admin'] } }).lean();
      if (!d) return undefined;
      return {
        ...docToId(d),
        createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
      } as StoredUser;
    }
    return this.state.users.find((u) => u.role === 'super_admin' || u.role === 'admin');
  }

  async createUser(user: StoredUser): Promise<StoredUser> {
    if (this.mongoConnected) {
      const created: any = await UserModel.create({
        name: user.name,
        email: user.email,
        passwordHash: user.passwordHash,
        role: user.role,
        avatarUrl: user.avatarUrl,
        status: user.status,
        verified: user.verified,
        isSample: Boolean(user.isSample),
        preferences: user.preferences,
      });
      return {
        ...docToId(created.toObject()),
        createdAt: new Date(created.createdAt).toISOString(),
      } as StoredUser;
    }
    this.state.users.push(user);
    this.persist();
    return user;
  }

  async updateUser(id: string, patch: Partial<StoredUser>): Promise<StoredUser | undefined> {
    if (this.mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(id)) return undefined;
      const updated: any = await UserModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      if (!updated) return undefined;
      return {
        ...docToId(updated),
        createdAt: new Date(updated.createdAt).toISOString(),
      } as StoredUser;
    }
    const idx = this.state.users.findIndex((u) => u.id === id);
    if (idx === -1) return undefined;
    this.state.users[idx] = { ...this.state.users[idx], ...patch };
    this.persist();
    return this.state.users[idx];
  }

  async deleteUser(id: string): Promise<boolean> {
    if (this.mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const target: any = await UserModel.findById(id).lean();
      if (!target) return false;
      await UserModel.deleteOne({ _id: id });
      await StudentProfileModel.deleteMany({ userId: id });
      await RecruiterProfileModel.deleteMany({ userId: id });
      await SavedJobModel.deleteMany({ studentId: id });
      await NotificationModel.deleteMany({ userId: id });
      if (target.role === 'student') {
        await ApplicationModel.deleteMany({ studentId: id });
      } else if (target.role === 'recruiter') {
        const jobs = await JobModel.find({ recruiterId: id }).select('_id').lean();
        const jobIds = jobs.map((j: any) => j._id);
        await JobModel.deleteMany({ recruiterId: id });
        await ApplicationModel.deleteMany({ $or: [{ recruiterId: id }, { jobId: { $in: jobIds } }] });
        await SavedJobModel.deleteMany({ jobId: { $in: jobIds } });
      }
      return true;
    }

    const idx = this.state.users.findIndex((u) => u.id === id);
    if (idx === -1) return false;
    const target = this.state.users[idx];
    this.state.users.splice(idx, 1);
    this.state.studentProfiles = this.state.studentProfiles.filter((p) => p.userId !== id);
    this.state.recruiterProfiles = this.state.recruiterProfiles.filter((p) => p.userId !== id);
    this.state.savedJobs = this.state.savedJobs.filter((s) => s.studentId !== id);
    this.state.notifications = this.state.notifications.filter((n) => n.userId !== id);
    if (target.role === 'student') {
      this.state.applications = this.state.applications.filter((a) => a.studentId !== id);
    } else if (target.role === 'recruiter') {
      const removedJobIds = new Set(
        this.state.jobs.filter((j) => j.recruiterId === id).map((j) => j.id)
      );
      this.state.jobs = this.state.jobs.filter((j) => j.recruiterId !== id);
      this.state.applications = this.state.applications.filter(
        (a) => !removedJobIds.has(a.jobId) && a.recruiterId !== id
      );
      this.state.savedJobs = this.state.savedJobs.filter((s) => !removedJobIds.has(s.jobId));
    }
    this.persist();
    return true;
  }

  async getStudentProfile(userId: string): Promise<StudentProfile | undefined> {
    if (this.mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(userId)) return undefined;
      const d: any = await StudentProfileModel.findOne({ userId }).lean();
      if (!d) return undefined;
      return {
        ...docToId(d),
        userId: String(d.userId),
        updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
      } as StudentProfile;
    }
    return this.state.studentProfiles.find((p) => p.userId === userId);
  }

  async getStudentProfiles(): Promise<StudentProfile[]> {
    if (this.mongoConnected) {
      const docs = await StudentProfileModel.find().lean();
      return docs.map((d: any) => ({
        ...docToId(d),
        userId: String(d.userId),
        updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
      })) as StudentProfile[];
    }
    return this.state.studentProfiles;
  }

  async upsertStudentProfile(
    userId: string,
    patch: Partial<StudentProfile>
  ): Promise<StudentProfile> {
    if (this.mongoConnected) {
      const existing = await this.getStudentProfile(userId);
      const merged = { ...(existing || {}), ...patch };
      const completionPercentage = calculateProfileCompletion(merged);
      const updated: any = await StudentProfileModel.findOneAndUpdate(
        { userId },
        { $set: { ...patch, userId, completionPercentage } },
        { upsert: true, new: true }
      ).lean();
      return {
        ...docToId(updated),
        userId: String(updated.userId),
        updatedAt: new Date(updated.updatedAt).toISOString(),
      } as StudentProfile;
    }

    const existing = this.state.studentProfiles.find((p) => p.userId === userId);
    if (existing) {
      const merged: StudentProfile = {
        ...existing,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      merged.completionPercentage = calculateProfileCompletion(merged);
      const idx = this.state.studentProfiles.findIndex((p) => p.userId === userId);
      this.state.studentProfiles[idx] = merged;
      this.persist();
      return merged;
    }
    const created: StudentProfile = {
      id: this.newId('stu_prof'),
      userId,
      headline: '',
      bio: '',
      phone: '',
      location: '',
      skills: [],
      preferredRoles: [],
      education: [],
      experience: [],
      resume: null,
      ...patch,
      completionPercentage: 0,
      updatedAt: new Date().toISOString(),
    };
    created.completionPercentage = calculateProfileCompletion(created);
    this.state.studentProfiles.push(created);
    this.persist();
    return created;
  }

  async getCompanies(): Promise<Company[]> {
    if (this.mongoConnected) {
      const docs = await CompanyModel.find().lean();
      return docs.map((d: any) => ({
        ...docToId(d),
        createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
      })) as Company[];
    }
    return this.state.companies;
  }

  async getCompanyById(id: string): Promise<Company | undefined> {
    if (this.mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(id)) return undefined;
      const d: any = await CompanyModel.findById(id).lean();
      if (!d) return undefined;
      return {
        ...docToId(d),
        createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
      } as Company;
    }
    return this.state.companies.find((c) => c.id === id);
  }

  async createCompany(company: Company): Promise<Company> {
    if (this.mongoConnected) {
      const created: any = await CompanyModel.create({
        name: company.name,
        industry: company.industry,
        size: company.size,
        headquarters: company.headquarters,
        website: company.website,
        logoUrl: company.logoUrl,
        description: company.description,
        logoInitials: company.logoInitials,
        verified: company.verified,
        isSample: Boolean(company.isSample),
      });
      return {
        ...docToId(created.toObject()),
        createdAt: new Date(created.createdAt).toISOString(),
      } as Company;
    }
    this.state.companies.push(company);
    this.persist();
    return company;
  }

  async updateCompany(id: string, patch: Partial<Company>): Promise<Company | undefined> {
    if (this.mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(id)) return undefined;
      const updated: any = await CompanyModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      if (!updated) return undefined;
      return {
        ...docToId(updated),
        createdAt: new Date(updated.createdAt).toISOString(),
      } as Company;
    }
    const idx = this.state.companies.findIndex((c) => c.id === id);
    if (idx === -1) return undefined;
    this.state.companies[idx] = { ...this.state.companies[idx], ...patch };
    this.persist();
    return this.state.companies[idx];
  }

  async getRecruiterProfile(userId: string): Promise<RecruiterProfile | undefined> {
    if (this.mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(userId)) return undefined;
      const d: any = await RecruiterProfileModel.findOne({ userId }).lean();
      if (!d) return undefined;
      return {
        ...docToId(d),
        userId: String(d.userId),
        companyId: String(d.companyId),
        updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
      } as RecruiterProfile;
    }
    return this.state.recruiterProfiles.find((p) => p.userId === userId);
  }

  async upsertRecruiterProfile(
    userId: string,
    patch: Partial<RecruiterProfile>
  ): Promise<RecruiterProfile> {
    if (this.mongoConnected) {
      const updated: any = await RecruiterProfileModel.findOneAndUpdate(
        { userId },
        { $set: { ...patch, userId } },
        { upsert: true, new: true }
      ).lean();
      return {
        ...docToId(updated),
        userId: String(updated.userId),
        companyId: String(updated.companyId),
        updatedAt: new Date(updated.updatedAt).toISOString(),
      } as RecruiterProfile;
    }

    const idx = this.state.recruiterProfiles.findIndex((p) => p.userId === userId);
    if (idx !== -1) {
      this.state.recruiterProfiles[idx] = {
        ...this.state.recruiterProfiles[idx],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      this.persist();
      return this.state.recruiterProfiles[idx];
    }
    const created: RecruiterProfile = {
      id: this.newId('rec_prof'),
      userId,
      companyId: patch.companyId || '',
      title: patch.title || 'Technical Recruiter',
      phone: patch.phone || '',
      department: patch.department || 'Talent Acquisition',
      linkedinUrl: patch.linkedinUrl || '',
      updatedAt: new Date().toISOString(),
    };
    this.state.recruiterProfiles.push(created);
    this.persist();
    return created;
  }

  async getJobs(): Promise<Job[]> {
    if (this.mongoConnected) {
      const docs = await JobModel.find().lean();
      return docs.map((d: any) => ({
        ...docToId(d),
        recruiterId: String(d.recruiterId),
        companyId: String(d.companyId),
        createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
        updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
      })) as Job[];
    }
    return this.state.jobs;
  }

  async getJobById(id: string): Promise<Job | undefined> {
    if (this.mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(id)) return undefined;
      const d: any = await JobModel.findById(id).lean();
      if (!d) return undefined;
      return {
        ...docToId(d),
        recruiterId: String(d.recruiterId),
        companyId: String(d.companyId),
        createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
        updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
      } as Job;
    }
    return this.state.jobs.find((j) => j.id === id);
  }

  async createJob(job: Job): Promise<Job> {
    if (this.mongoConnected) {
      const created: any = await JobModel.create({
        recruiterId: job.recruiterId,
        companyId: job.companyId,
        title: job.title,
        category: job.category,
        jobType: job.jobType,
        workMode: job.workMode,
        location: job.location,
        salaryMin: job.salaryMin,
        salaryMax: job.salaryMax,
        currency: job.currency,
        salaryPeriod: job.salaryPeriod,
        experienceLevel: job.experienceLevel,
        duration: job.duration,
        description: job.description,
        responsibilities: job.responsibilities,
        requirements: job.requirements,
        skills: job.skills,
        deadline: job.deadline,
        moderationStatus: job.moderationStatus,
        lifecycleStatus: job.lifecycleStatus,
        isSample: Boolean(job.isSample),
      });
      const obj = created.toObject();
      return {
        ...docToId(obj),
        recruiterId: String(obj.recruiterId),
        companyId: String(obj.companyId),
        createdAt: new Date(obj.createdAt).toISOString(),
        updatedAt: new Date(obj.updatedAt).toISOString(),
      } as Job;
    }
    this.state.jobs.unshift(job);
    this.persist();
    return job;
  }

  async updateJob(id: string, patch: Partial<Job>): Promise<Job | undefined> {
    if (this.mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(id)) return undefined;
      const updated: any = await JobModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      if (!updated) return undefined;
      return {
        ...docToId(updated),
        recruiterId: String(updated.recruiterId),
        companyId: String(updated.companyId),
        createdAt: new Date(updated.createdAt).toISOString(),
        updatedAt: new Date(updated.updatedAt).toISOString(),
      } as Job;
    }
    const idx = this.state.jobs.findIndex((j) => j.id === id);
    if (idx === -1) return undefined;
    this.state.jobs[idx] = {
      ...this.state.jobs[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this.persist();
    return this.state.jobs[idx];
  }

  async deleteJob(id: string): Promise<boolean> {
    if (this.mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await JobModel.deleteOne({ _id: id });
      if (res.deletedCount === 0) return false;
      await ApplicationModel.deleteMany({ jobId: id });
      await SavedJobModel.deleteMany({ jobId: id });
      return true;
    }
    const idx = this.state.jobs.findIndex((j) => j.id === id);
    if (idx === -1) return false;
    this.state.jobs.splice(idx, 1);
    this.state.applications = this.state.applications.filter((a) => a.jobId !== id);
    this.state.savedJobs = this.state.savedJobs.filter((s) => s.jobId !== id);
    this.persist();
    return true;
  }

  async getApplications(): Promise<Application[]> {
    if (this.mongoConnected) {
      const docs = await ApplicationModel.find().lean();
      return docs.map((d: any) => ({
        ...docToId(d),
        jobId: String(d.jobId),
        studentId: String(d.studentId),
        recruiterId: String(d.recruiterId),
        createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
        updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
      })) as Application[];
    }
    return this.state.applications;
  }

  async getApplicationById(id: string): Promise<Application | undefined> {
    if (this.mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(id)) return undefined;
      const d: any = await ApplicationModel.findById(id).lean();
      if (!d) return undefined;
      return {
        ...docToId(d),
        jobId: String(d.jobId),
        studentId: String(d.studentId),
        recruiterId: String(d.recruiterId),
        createdAt: new Date(d.createdAt).toISOString(),
        updatedAt: new Date(d.updatedAt).toISOString(),
      } as Application;
    }
    return this.state.applications.find((a) => a.id === id);
  }

  async findApplication(jobId: string, studentId: string): Promise<Application | undefined> {
    if (this.mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(jobId) || !mongoose.Types.ObjectId.isValid(studentId)) {
        return undefined;
      }
      const d: any = await ApplicationModel.findOne({ jobId, studentId }).lean();
      if (!d) return undefined;
      return {
        ...docToId(d),
        jobId: String(d.jobId),
        studentId: String(d.studentId),
        recruiterId: String(d.recruiterId),
        createdAt: new Date(d.createdAt).toISOString(),
        updatedAt: new Date(d.updatedAt).toISOString(),
      } as Application;
    }
    return this.state.applications.find((a) => a.jobId === jobId && a.studentId === studentId);
  }

  async createApplication(app: Application): Promise<Application> {
    if (this.mongoConnected) {
      const created: any = await ApplicationModel.create({
        jobId: app.jobId,
        studentId: app.studentId,
        recruiterId: app.recruiterId,
        status: app.status,
        coverNote: app.coverNote,
        resumeSnapshot: app.resumeSnapshot,
        timeline: app.timeline,
        isSample: Boolean(app.isSample),
      });
      const obj = created.toObject();
      return {
        ...docToId(obj),
        jobId: String(obj.jobId),
        studentId: String(obj.studentId),
        recruiterId: String(obj.recruiterId),
        createdAt: new Date(obj.createdAt).toISOString(),
        updatedAt: new Date(obj.updatedAt).toISOString(),
      } as Application;
    }
    this.state.applications.unshift(app);
    this.persist();
    return app;
  }

  async updateApplication(id: string, patch: Partial<Application>): Promise<Application | undefined> {
    if (this.mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(id)) return undefined;
      const updated: any = await ApplicationModel.findByIdAndUpdate(
        id,
        { $set: patch },
        { new: true }
      ).lean();
      if (!updated) return undefined;
      return {
        ...docToId(updated),
        jobId: String(updated.jobId),
        studentId: String(updated.studentId),
        recruiterId: String(updated.recruiterId),
        createdAt: new Date(updated.createdAt).toISOString(),
        updatedAt: new Date(updated.updatedAt).toISOString(),
      } as Application;
    }
    const idx = this.state.applications.findIndex((a) => a.id === id);
    if (idx === -1) return undefined;
    this.state.applications[idx] = {
      ...this.state.applications[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this.persist();
    return this.state.applications[idx];
  }

  async deleteApplication(id: string): Promise<boolean> {
    if (this.mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await ApplicationModel.deleteOne({ _id: id });
      return res.deletedCount > 0;
    }
    const idx = this.state.applications.findIndex((a) => a.id === id);
    if (idx === -1) return false;
    this.state.applications.splice(idx, 1);
    this.persist();
    return true;
  }

  async getSavedJobsByStudent(studentId: string): Promise<SavedJob[]> {
    if (this.mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(studentId)) return [];
      const docs = await SavedJobModel.find({ studentId }).lean();
      return docs.map((d: any) => ({
        ...docToId(d),
        studentId: String(d.studentId),
        jobId: String(d.jobId),
        createdAt: new Date(d.createdAt).toISOString(),
      })) as SavedJob[];
    }
    return this.state.savedJobs.filter((s) => s.studentId === studentId);
  }

  async toggleSavedJob(studentId: string, jobId: string): Promise<{ saved: boolean }> {
    if (this.mongoConnected) {
      const existing = await SavedJobModel.findOne({ studentId, jobId }).lean();
      if (existing) {
        await SavedJobModel.deleteOne({ _id: existing._id });
        return { saved: false };
      }
      await SavedJobModel.create({ studentId, jobId });
      return { saved: true };
    }
    const idx = this.state.savedJobs.findIndex(
      (s) => s.studentId === studentId && s.jobId === jobId
    );
    if (idx !== -1) {
      this.state.savedJobs.splice(idx, 1);
      this.persist();
      return { saved: false };
    }
    this.state.savedJobs.unshift({
      id: this.newId('sav'),
      studentId,
      jobId,
      createdAt: new Date().toISOString(),
    });
    this.persist();
    return { saved: true };
  }

  async removeSavedJob(studentId: string, jobId: string): Promise<boolean> {
    if (this.mongoConnected) {
      const res = await SavedJobModel.deleteOne({ studentId, jobId });
      return res.deletedCount > 0;
    }
    const before = this.state.savedJobs.length;
    this.state.savedJobs = this.state.savedJobs.filter(
      (s) => !(s.studentId === studentId && s.jobId === jobId)
    );
    if (this.state.savedJobs.length !== before) {
      this.persist();
      return true;
    }
    return false;
  }

  async getNotificationsByUser(userId: string): Promise<NotificationItem[]> {
    if (this.mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(userId)) return [];
      const docs = await NotificationModel.find({ userId }).sort({ createdAt: -1 }).limit(100).lean();
      return docs.map((d: any) => ({
        ...docToId(d),
        userId: String(d.userId),
        createdAt: new Date(d.createdAt).toISOString(),
      })) as NotificationItem[];
    }
    return this.state.notifications
      .filter((n) => n.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createNotification(
    input: Omit<NotificationItem, 'id' | 'read' | 'createdAt'>
  ): Promise<NotificationItem> {
    if (this.mongoConnected) {
      const created: any = await NotificationModel.create({
        ...input,
        read: false,
      });
      const obj = created.toObject();
      return {
        ...docToId(obj),
        userId: String(obj.userId),
        createdAt: new Date(obj.createdAt).toISOString(),
      } as NotificationItem;
    }
    const item: NotificationItem = {
      id: this.newId('not'),
      read: false,
      createdAt: new Date().toISOString(),
      ...input,
    };
    this.state.notifications.unshift(item);
    if (this.state.notifications.length > 500) {
      this.state.notifications = this.state.notifications.slice(0, 500);
    }
    this.persist();
    return item;
  }

  async markNotificationRead(id: string, userId: string): Promise<boolean> {
    if (this.mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await NotificationModel.updateOne({ _id: id, userId }, { $set: { read: true } });
      return res.modifiedCount > 0;
    }
    const n = this.state.notifications.find((item) => item.id === id && item.userId === userId);
    if (!n) return false;
    n.read = true;
    this.persist();
    return true;
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    if (this.mongoConnected) {
      await NotificationModel.updateMany({ userId, read: false }, { $set: { read: true } });
      return;
    }
    let changed = false;
    for (const n of this.state.notifications) {
      if (n.userId === userId && !n.read) {
        n.read = true;
        changed = true;
      }
    }
    if (changed) this.persist();
  }

  async countByRole(role: UserRole): Promise<number> {
    if (this.mongoConnected) {
      return UserModel.countDocuments({ role });
    }
    return this.state.users.filter((u) => u.role === role).length;
  }
}

export const store = new DataStore();
