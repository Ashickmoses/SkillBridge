# SkillBridge – Full-Stack Career Portal

SkillBridge is a full-stack career portal built with React, TypeScript, Tailwind CSS, Express.js, JWT + bcrypt authentication, and MongoDB/Mongoose schemas. It provides role-isolated workspaces for **Students**, **Recruiters**, and **Administrators**.

## Key Features

- **Role-Based Access Control (RBAC)**: Separate Student, Recruiter, and Administrator dashboards guarded by server-verified JWT tokens and role middleware.
- **Student Workspace**: Profile builder with completion percentage, validated PDF/DOC/DOCX resume upload & download, skill-matched job recommendations, bookmarking, and multi-stage application activity timelines.
- **Recruiter Workspace**: Company profile management, job & internship posting/editing, active/expired lifecycle controls, candidate inspector modal, resume downloads, and pipeline stage updates (`Applied`, `Under Review`, `Shortlisted`, `Rejected`, `Selected`).
- **Administrator Console**: Provisioned `super_admin` bootstrap (`npm run seed:super-admin`), Super Admin-only creation of `admin` accounts, user verification & suspension, job approval/rejection moderation queue, and live vs. sample analytics transparency.
- **Light & Dark Modes**: Full Tailwind v4 dual-theme support across all 20 pages.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

- Optional MongoDB connection: set `MONGODB_URI` in environment variables (when unset, SkillBridge runs with an atomic local persistent store in `data/skillbridge-store.json`).
- Super Admin setup: configure `SUPER_ADMIN_NAME`, `SUPER_ADMIN_EMAIL`, and `SUPER_ADMIN_PASSWORD` in environment variables and run `npm run seed:super-admin` (or let the server auto-provision if no Super Admin exists yet).

## Production Build & Docker

```bash
npm run lint
npm run build
npm start
```

Or run with MongoDB via Docker Compose:

```bash
docker compose up --build
```

See `docs/CAPSTONE_DOCUMENTATION.md` for architecture diagrams, database schema design, REST API documentation, and capstone demonstration script.
