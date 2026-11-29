import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      index: true,
    },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['student', 'recruiter', 'admin', 'super_admin'],
      required: true,
      index: true,
    },
    avatarUrl: { type: String, maxlength: 500 },
    status: { type: String, enum: ['active', 'suspended'], default: 'active', index: true },
    verified: { type: Boolean, default: false },
    isSample: { type: Boolean, default: false, index: true },
    preferences: {
      emailNotifications: { type: Boolean, default: true },
      applicationUpdates: { type: Boolean, default: true },
      jobRecommendations: { type: Boolean, default: true },
      profileVisible: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

UserSchema.index({ role: 1, status: 1 });

const StudentProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    headline: { type: String, default: '', trim: true, maxlength: 200 },
    bio: { type: String, default: '', trim: true, maxlength: 2000 },
    phone: { type: String, default: '', trim: true, maxlength: 40 },
    location: { type: String, default: '', trim: true, maxlength: 120, index: true },
    skills: [{ type: String, trim: true, maxlength: 50 }],
    preferredRoles: [{ type: String, trim: true, maxlength: 80 }],
    education: [
      {
        institution: { type: String, trim: true, maxlength: 150 },
        degree: { type: String, trim: true, maxlength: 80 },
        fieldOfStudy: { type: String, trim: true, maxlength: 100 },
        startYear: { type: String, trim: true, maxlength: 12 },
        endYear: { type: String, trim: true, maxlength: 12 },
        gpa: { type: String, trim: true, maxlength: 20 },
      },
    ],
    experience: [
      {
        title: { type: String, trim: true, maxlength: 120 },
        company: { type: String, trim: true, maxlength: 120 },
        location: { type: String, trim: true, maxlength: 100 },
        startDate: { type: String, trim: true, maxlength: 30 },
        endDate: { type: String, trim: true, maxlength: 30 },
        current: Boolean,
        description: { type: String, trim: true, maxlength: 1000 },
      },
    ],
    portfolioUrl: { type: String, trim: true, maxlength: 300 },
    githubUrl: { type: String, trim: true, maxlength: 300 },
    linkedinUrl: { type: String, trim: true, maxlength: 300 },
    resume: {
      filename: String,
      originalName: String,
      mimeType: String,
      sizeBytes: Number,
      uploadedAt: String,
    },
    placementStory: {
      quote: { type: String, trim: true, maxlength: 400 },
      permissionGranted: { type: Boolean, default: false },
      updatedAt: { type: String, maxlength: 40 },
    },
    completionPercentage: { type: Number, default: 0, min: 0, max: 100 },
  },
  { timestamps: true }
);

StudentProfileSchema.index({ skills: 1 });

const CompanySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120, index: true },
    industry: { type: String, required: true, trim: true, maxlength: 100 },
    size: { type: String, default: '50-200', maxlength: 60 },
    headquarters: { type: String, required: true, trim: true, maxlength: 120 },
    website: { type: String, trim: true, maxlength: 300 },
    logoUrl: { type: String, trim: true, maxlength: 500 },
    description: { type: String, default: '', trim: true, maxlength: 2000 },
    logoInitials: { type: String, required: true, trim: true, maxlength: 4 },
    verified: { type: Boolean, default: false, index: true },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const RecruiterProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    title: { type: String, default: 'Talent Acquisition Lead', trim: true, maxlength: 120 },
    phone: { type: String, default: '', trim: true, maxlength: 40 },
    department: { type: String, default: 'People & Recruiting', trim: true, maxlength: 100 },
    linkedinUrl: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

const JobSchema = new Schema(
  {
    recruiterId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 150, index: true },
    category: { type: String, required: true, trim: true, maxlength: 80, index: true },
    jobType: {
      type: String,
      enum: ['Full-time', 'Internship', 'Part-time', 'Contract'],
      required: true,
      index: true,
    },
    workMode: { type: String, enum: ['Remote', 'Hybrid', 'On-site'], required: true, index: true },
    location: { type: String, required: true, trim: true, maxlength: 120, index: true },
    salaryMin: { type: Number, required: true, min: 0 },
    salaryMax: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator(this: { salaryMin?: number }, val: number) {
          return typeof this.salaryMin !== 'number' || val >= this.salaryMin;
        },
        message: 'salaryMax must be greater than or equal to salaryMin',
      },
    },
    currency: { type: String, default: 'USD', maxlength: 10 },
    salaryPeriod: { type: String, enum: ['year', 'month'], default: 'year' },
    experienceLevel: { type: String, default: 'Entry Level', maxlength: 80 },
    duration: { type: String, maxlength: 60 },
    description: { type: String, required: true, minlength: 20, maxlength: 6000 },
    responsibilities: [{ type: String, maxlength: 300 }],
    requirements: [{ type: String, maxlength: 300 }],
    skills: [{ type: String, trim: true, maxlength: 60, index: true }],
    deadline: { type: String, required: true, maxlength: 20 },
    moderationStatus: {
      type: String,
      enum: ['approved', 'pending', 'rejected'],
      default: 'pending',
      index: true,
    },
    moderationNote: { type: String, maxlength: 400 },
    lifecycleStatus: {
      type: String,
      enum: ['active', 'expired'],
      default: 'active',
      index: true,
    },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true }
);

JobSchema.index({ moderationStatus: 1, lifecycleStatus: 1, createdAt: -1 });

const ApplicationSchema = new Schema(
  {
    jobId: { type: Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    recruiterId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: ['Applied', 'Under Review', 'Shortlisted', 'Rejected', 'Selected'],
      default: 'Applied',
      index: true,
    },
    coverNote: { type: String, default: '', trim: true, maxlength: 2000 },
    resumeSnapshot: {
      filename: String,
      originalName: String,
      mimeType: String,
      sizeBytes: Number,
      uploadedAt: String,
    },
    timeline: [
      {
        status: String,
        timestamp: String,
        note: { type: String, maxlength: 500 },
        updatedByRole: String,
      },
    ],
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ApplicationSchema.index({ jobId: 1, studentId: 1 }, { unique: true });
ApplicationSchema.index({ recruiterId: 1, status: 1, updatedAt: -1 });

const SavedJobSchema = new Schema(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    jobId: { type: Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
  },
  { timestamps: true }
);

SavedJobSchema.index({ studentId: 1, jobId: 1 }, { unique: true });

const NotificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    type: {
      type: String,
      enum: ['application', 'moderation', 'system', 'recommendation'],
      default: 'system',
    },
    link: { type: String, maxlength: 200 },
    read: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

NotificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const StudentProfileModel =
  mongoose.models.StudentProfile || mongoose.model('StudentProfile', StudentProfileSchema);
export const CompanyModel = mongoose.models.Company || mongoose.model('Company', CompanySchema);
export const RecruiterProfileModel =
  mongoose.models.RecruiterProfile || mongoose.model('RecruiterProfile', RecruiterProfileSchema);
export const JobModel = mongoose.models.Job || mongoose.model('Job', JobSchema);
export const ApplicationModel =
  mongoose.models.Application || mongoose.model('Application', ApplicationSchema);
export const SavedJobModel = mongoose.models.SavedJob || mongoose.model('SavedJob', SavedJobSchema);
export const NotificationModel =
  mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);
