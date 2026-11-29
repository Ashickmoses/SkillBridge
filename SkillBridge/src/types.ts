export type UserRole = 'student' | 'recruiter' | 'admin' | 'super_admin';

export type JobType = 'Full-time' | 'Internship' | 'Part-time' | 'Contract';
export type WorkMode = 'Remote' | 'Hybrid' | 'On-site';
export type ModerationStatus = 'approved' | 'pending' | 'rejected';
export type JobLifecycleStatus = 'active' | 'expired';
export type ApplicationStatus =
  | 'Applied'
  | 'Under Review'
  | 'Shortlisted'
  | 'Rejected'
  | 'Selected';

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  status: 'active' | 'suspended';
  verified?: boolean;
  isSample?: boolean;
  preferences?: {
    emailNotifications: boolean;
    applicationUpdates: boolean;
    jobRecommendations: boolean;
    profileVisible: boolean;
  };
  createdAt: string;
}

export interface EducationEntry {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startYear: string;
  endYear: string;
  gpa?: string;
}

export interface ExperienceEntry {
  id: string;
  title: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface ResumeMetadata {
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface StudentProfile {
  id: string;
  userId: string;
  headline: string;
  bio: string;
  phone: string;
  location: string;
  skills: string[];
  preferredRoles: string[];
  education: EducationEntry[];
  experience: ExperienceEntry[];
  portfolioUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  resume?: ResumeMetadata | null;
  placementStory?: {
    quote: string;
    permissionGranted: boolean;
    updatedAt: string;
  };
  completionPercentage: number;
  updatedAt: string;
}

export interface Company {
  id: string;
  name: string;
  industry: string;
  size: string;
  headquarters: string;
  website?: string;
  logoUrl?: string;
  description: string;
  logoInitials: string;
  verified: boolean;
  isSample?: boolean;
  createdAt: string;
}

export interface RecruiterProfile {
  id: string;
  userId: string;
  companyId: string;
  title: string;
  phone: string;
  department: string;
  linkedinUrl?: string;
  updatedAt: string;
}

export interface Job {
  id: string;
  recruiterId: string;
  companyId: string;
  title: string;
  category: string;
  jobType: JobType;
  workMode: WorkMode;
  location: string;
  salaryMin: number;
  salaryMax: number;
  currency: string;
  salaryPeriod: 'year' | 'month';
  experienceLevel: string;
  duration?: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  skills: string[];
  deadline: string;
  moderationStatus: ModerationStatus;
  moderationNote?: string;
  lifecycleStatus: JobLifecycleStatus;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
  company?: Company;
  applicantCount?: number;
  hasApplied?: boolean;
  isSaved?: boolean;
  skillMatchScore?: number;
  matchedSkills?: string[];
}

export interface ApplicationTimelineEvent {
  status: ApplicationStatus;
  timestamp: string;
  note?: string;
  updatedByRole?: UserRole;
}

export interface Application {
  id: string;
  jobId: string;
  studentId: string;
  recruiterId: string;
  status: ApplicationStatus;
  coverNote: string;
  resumeSnapshot?: ResumeMetadata | null;
  timeline: ApplicationTimelineEvent[];
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
  job?: Job;
  company?: Company;
  student?: SafeUser;
  studentProfile?: StudentProfile;
}

export interface SavedJob {
  id: string;
  studentId: string;
  jobId: string;
  createdAt: string;
  job?: Job;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'application' | 'moderation' | 'system' | 'recommendation';
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface AnalyticsSummary {
  role: UserRole;
  isSampleDisclosure: string;
  kpis: {
    label: string;
    value: number;
    suffix?: string;
    subtext: string;
  }[];
  statusBreakdown: {
    label: string;
    count: number;
  }[];
  categoryBreakdown: {
    category: string;
    jobs: number;
    applications: number;
  }[];
  sampleVsLive: {
    sampleJobs: number;
    liveJobs: number;
    sampleUsers: number;
    liveUsers: number;
    sampleApplications: number;
    liveApplications: number;
  };
  recentActivities: {
    id: string;
    title: string;
    detail: string;
    timestamp: string;
    isSample?: boolean;
  }[];
}

export interface PublicPartnerSummary {
  id: string;
  name: string;
  industry: string;
  headquarters: string;
  website?: string;
  logoUrl?: string;
  logoInitials: string;
  verified: boolean;
  activeJobCount: number;
}

export interface PublicPlacementStory {
  id: string;
  studentName: string;
  studentHeadline: string;
  location: string;
  companyName: string;
  companyLogoInitials: string;
  companyLogoUrl?: string;
  jobTitle: string;
  quote: string;
}

export interface PublicOverviewData {
  stats: {
    totalStudents: number;
    activeRecruiters: number;
    availableJobs: number;
    placedStudents: number;
    liveJobs: number;
    sampleJobs: number;
  };
  partners: PublicPartnerSummary[];
  placements: {
    verifiedCount: number;
    stories: PublicPlacementStory[];
  };
  featuredJobs: Job[];
}
