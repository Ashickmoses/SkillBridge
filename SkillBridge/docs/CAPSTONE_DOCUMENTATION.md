# SkillBridge – Career Portal Capstone Technical Documentation

## 1. System Architecture Diagram

```text
+-------------------------------------------------------------------+
|                        Browser Client (SPA)                       |
|   React 19 + TypeScript + React Router + Tailwind CSS v4          |
|   - AuthContext (In-Memory JWT Bearer Token)                      |
|   - ThemeContext (Light / Dark Mode via html.dark)                |
|   - 20 Pages (Public, Student, Recruiter, Admin, Analytics)       |
+---------------------------------+---------------------------------+
                                  | HTTPS / REST JSON + Multipart
                                  v
+-------------------------------------------------------------------+
|                   Express.js API Server (server.ts)               |
|   - Security Headers & Origin-Validated CORS                      |
|   - JWT Auth & RBAC Middleware (student|recruiter|admin|super_admin)|
|   - Multer Resume Upload (5MB, PDF/DOC/DOCX, Path Confinement)    |
|   - Routes: /auth, /jobs, /applications, /profiles, /admin        |
+---------------------------------+---------------------------------+
                                  |
                 +----------------+----------------+
                 v                                 v
+---------------------------------+   +-----------------------------+
|  Mongoose ODM / MongoDB         |   | Local Persistent JSON Store |
|  (when MONGODB_URI configured)  |   | (data/skillbridge-store)    |
+---------------------------------+   +-----------------------------+
```

## 2. Database Schema Design (8 Collections)

1. **Users** (`_id`, `name`, `email` [unique], `passwordHash`, `role` [`student`|`recruiter`|`admin`|`super_admin`], `status` [`active`|`suspended`], `verified`, `preferences`, `createdAt`)
2. **StudentProfiles** (`_id`, `userId` -> `Users`, `headline`, `bio`, `phone`, `location`, `skills[]`, `preferredRoles[]`, `education[]`, `experience[]`, `portfolioUrl`, `githubUrl`, `linkedinUrl`, `resume`, `completionPercentage`)
3. **Companies** (`_id`, `name`, `industry`, `size`, `headquarters`, `website`, `description`, `logoInitials`, `verified`)
4. **RecruiterProfiles** (`_id`, `userId` -> `Users`, `companyId` -> `Companies`, `title`, `phone`, `department`, `linkedinUrl`)
5. **Jobs** (`_id`, `recruiterId` -> `Users`, `companyId` -> `Companies`, `title`, `category`, `jobType`, `workMode`, `location`, `salaryMin`, `salaryMax`, `currency`, `salaryPeriod`, `skills[]`, `deadline`, `moderationStatus` [`approved`|`pending`|`rejected`], `lifecycleStatus` [`active`|`expired`])
6. **Applications** (`_id`, `jobId` -> `Jobs`, `studentId` -> `Users`, `recruiterId` -> `Users`, `status`, `coverNote`, `resumeSnapshot`, `timeline[]`; unique compound index on `(jobId, studentId)`)
7. **SavedJobs** (`_id`, `studentId` -> `Users`, `jobId` -> `Jobs`; unique compound index on `(studentId, jobId)`)
8. **Notifications** (`_id`, `userId` -> `Users`, `title`, `message`, `type`, `link`, `read`, `createdAt`)

## 3. REST API Documentation

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register Student or Recruiter (`bcryptjs` hashed password, returns JWT).
- `POST /api/auth/login` — Authenticate user and issue 12h JWT Bearer token.
- `POST /api/auth/demo` — Issue preview token strictly for non-privileged sample `student` or `recruiter`.
- `GET /api/auth/admin/status` — Read-only check indicating whether a Super Admin or Admin account is provisioned.
- `GET /api/auth/me` — Fetch authenticated user, role profile, company, and unread notification count.
- `PATCH /api/auth/password` — Authenticated password change.

### Jobs & Internships (`/api/jobs`)
- `GET /api/jobs` — Search, filter (`category`, `jobType`, `workMode`, `location`, `minSalary`), sort, and paginate approved active jobs.
- `GET /api/jobs/recommended` — *(Student)* Ranked opportunities based on student skill overlap.
- `GET /api/jobs/mine` — *(Recruiter)* List recruiter's own postings across all moderation/lifecycle states.
- `GET /api/jobs/:id` — Detailed opportunity & company view.
- `POST /api/jobs` — *(Recruiter)* Create new job or internship posting.
- `PATCH /api/jobs/:id` — *(Recruiter Owner / Admin)* Edit job fields or toggle `active`/`expired`.
- `DELETE /api/jobs/:id` — *(Recruiter Owner / Admin)* Remove job and cascade cleanup.

### Applications (`/api/applications`)
- `POST /api/applications` — *(Student)* Apply with duplicate-submission guard and resume snapshot.
- `GET /api/applications/me` — *(Student)* View submitted applications and timelines.
- `GET /api/applications/recruiter` — *(Recruiter)* View and filter applicants for recruiter's postings.
- `PATCH /api/applications/:id/status` — *(Recruiter Owner / Admin)* Update stage (`Applied`, `Under Review`, `Shortlisted`, `Rejected`, `Selected`), append timeline entry, and notify student.
- `DELETE /api/applications/:id` — *(Student)* Withdraw application while in `Applied` stage.

### Profiles, Resumes & Workspace (`/api/profiles`, `/api/resumes`, `/api/saved-jobs`, `/api/notifications`, `/api/analytics`, `/api/admin`)
- `GET/PUT /api/profiles/student` — Read and update student profile + recompute completion percentage.
- `POST/DELETE /api/profiles/resume` — Upload (`.pdf`/`.doc`/`.docx`, <= 5 MB) or remove resume.
- `GET /api/resumes/:filename` — Authorized file download with path traversal confinement.
- `GET/PUT /api/profiles/recruiter` — Read and update recruiter & company profile.
- `GET/POST/DELETE /api/saved-jobs` — Bookmark management.
- `GET/PATCH /api/notifications` — Real-time notifications feed and read state.
- `GET /api/analytics/dashboard` — Role-scoped KPIs, pipeline counts, and live vs. sample breakdown.
- `POST /api/admin/admins` — *(Super Admin only)* Provision an additional `admin` account.
- `GET/PATCH/DELETE /api/admin/users`, `GET/PATCH /api/admin/jobs`, `GET /api/admin/applications` — Administrator & Super Admin governance endpoints.

## 4. Demonstration Video Script (5 Minutes)

1. **0:00–0:45 — Problem Statement & Landing Page**: Introduce SkillBridge as a role-segregated campus career platform. Demonstrate search bar, theme toggle, and clean SaaS layout.
2. **0:45–2:00 — Student Experience**: Sign in as Sample Student (or register live), inspect Profile Completion %, upload a PDF resume in Resume Manager, browse `/internships` with filters, apply to an opening, and inspect the Activity Timeline in Application Tracking.
3. **2:00–3:15 — Recruiter Experience**: Switch to Recruiter Workspace, post a new engineering role, inspect incoming applicants, download a student's resume PDF, and move a candidate to `Shortlisted` with a note—showing the student notification trigger.
4. **3:15–4:15 — Administrator Governance**: Initialize or sign in to Administrator Console, approve a pending job posting in the moderation queue, verify/suspend a user, and inspect Analytics (highlighting transparent Sample vs. Live metrics).
5. **4:15–5:00 — Architecture, Security & Deployment**: Summarize JWT RBAC middleware, bcrypt hashing, path-confined resume storage, Docker Compose, and GitHub Actions CI.
