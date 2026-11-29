import { Plus, Save, Trash2, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { PortalLayout } from '../../components/PortalLayout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useToast } from '../../context/ToastContext.tsx';
import type { EducationEntry, ExperienceEntry, StudentProfile } from '../../types.ts';

export function StudentProfilePage() {
  const { user, studentProfile, apiFetch, refreshMe } = useAuth();
  const { notify } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [preferredRoles, setPreferredRoles] = useState<string[]>([]);
  const [roleInput, setRoleInput] = useState('');
  const [education, setEducation] = useState<EducationEntry[]>([]);
  const [experience, setExperience] = useState<ExperienceEntry[]>([]);
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [hasVerifiedPlacement, setHasVerifiedPlacement] = useState(false);
  const [storyQuote, setStoryQuote] = useState('');
  const [storyPermission, setStoryPermission] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) setName(user.name);
    if (studentProfile) {
      setHeadline(studentProfile.headline || '');
      setBio(studentProfile.bio || '');
      setPhone(studentProfile.phone || '');
      setLocation(studentProfile.location || '');
      setSkills(studentProfile.skills || []);
      setPreferredRoles(studentProfile.preferredRoles || []);
      setEducation(studentProfile.education || []);
      setExperience(studentProfile.experience || []);
      setPortfolioUrl(studentProfile.portfolioUrl || '');
      setGithubUrl(studentProfile.githubUrl || '');
      setLinkedinUrl(studentProfile.linkedinUrl || '');
      setStoryQuote(studentProfile.placementStory?.quote || '');
      setStoryPermission(Boolean(studentProfile.placementStory?.permissionGranted));
    }
  }, [user, studentProfile]);

  useEffect(() => {
    apiFetch<{ items: { status: string; isSample?: boolean }[] }>('/api/applications/me')
      .then((res) => {
        setHasVerifiedPlacement(
          res.items.some((a) => !a.isSample && a.status === 'Selected')
        );
      })
      .catch(() => {});
  }, [apiFetch]);

  const addSkill = () => {
    const val = skillInput.trim();
    if (val && !skills.includes(val)) {
      setSkills([...skills, val]);
    }
    setSkillInput('');
  };

  const addRole = () => {
    const val = roleInput.trim();
    if (val && !preferredRoles.includes(val)) {
      setPreferredRoles([...preferredRoles, val]);
    }
    setRoleInput('');
  };

  const addEducation = () => {
    setEducation([
      ...education,
      {
        id: `edu_${Date.now()}`,
        institution: '',
        degree: 'B.Tech',
        fieldOfStudy: 'Computer Science',
        startYear: '2023',
        endYear: '2027',
        gpa: '',
      },
    ]);
  };

  const updateEducationField = (idx: number, patch: Partial<EducationEntry>) => {
    setEducation((prev) => prev.map((entry, i) => (i === idx ? { ...entry, ...patch } : entry)));
  };

  const addExperience = () => {
    setExperience([
      ...experience,
      {
        id: `exp_${Date.now()}`,
        title: '',
        company: '',
        location: 'Remote',
        startDate: '',
        endDate: '',
        current: false,
        description: '',
      },
    ]);
  };

  const updateExperienceField = (idx: number, patch: Partial<ExperienceEntry>) => {
    setExperience((prev) => prev.map((entry, i) => (i === idx ? { ...entry, ...patch } : entry)));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch<{ profile: StudentProfile }>('/api/profiles/student', {
        method: 'PUT',
        body: JSON.stringify({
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
          ...(hasVerifiedPlacement
            ? {
                placementStory: {
                  quote: storyQuote,
                  permissionGranted: storyPermission,
                },
              }
            : {}),
        }),
      });
      await refreshMe();
      notify('Profile updated', 'success', 'Your completion score and recommendations refreshed.');
    } catch (err) {
      notify('Unable to save profile', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PortalLayout
      breadcrumb="Student Profile"
      title="Professional Profile"
      subtitle={`Profile completion: ${studentProfile?.completionPercentage ?? 0}% — recruiters inspect these details when reviewing your applications.`}
    >
      <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
        <section className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#172554] dark:text-white">
            Personal Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Bengaluru, India"
                className="w-full px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Phone Number
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Professional Headline
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Final-Year CS Student · React & Node.js"
                className="w-full px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Summary Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Summarize your technical focus, capstone work, and career interests..."
              className="w-full px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm"
            />
          </div>
        </section>

        <section className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[#172554] dark:text-white">
              Technical Skills
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Used to compute your skill match score on open jobs and internships.
            </p>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill();
                  }
                }}
                placeholder="Add skill (e.g. TypeScript, MongoDB)"
                className="flex-1 px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm"
              />
              <button
                type="button"
                onClick={addSkill}
                className="px-4 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
              >
                Add
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {skills.map((sk) => (
                <button
                  key={sk}
                  type="button"
                  onClick={() => setSkills(skills.filter((s) => s !== sk))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium hover:border-rose-300"
                >
                  <span>{sk}</span>
                  <X className="w-3 h-3 text-slate-400" />
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Preferred Target Roles
            </h3>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addRole();
                  }
                }}
                placeholder="e.g. Full-Stack Engineer"
                className="flex-1 px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-sm"
              />
              <button
                type="button"
                onClick={addRole}
                className="px-4 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
              >
                Add
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {preferredRoles.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setPreferredRoles(preferredRoles.filter((x) => x !== r))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium"
                >
                  <span>{r}</span>
                  <X className="w-3 h-3 text-slate-400" />
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#172554] dark:text-white">
              Education
            </h2>
            <button
              type="button"
              onClick={addEducation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Education
            </button>
          </div>

          {education.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add your degree and university to boost profile completeness.
            </p>
          ) : (
            <div className="space-y-4 divide-y divide-slate-100 dark:divide-slate-800">
              {education.map((edu, idx) => (
                <div key={edu.id} className="pt-4 first:pt-0 grid grid-cols-1 sm:grid-cols-6 gap-3">
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Institution
                    </label>
                    <input
                      type="text"
                      value={edu.institution}
                      onChange={(e) => updateEducationField(idx, { institution: e.target.value })}
                      placeholder="University / Institute"
                      className="w-full px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-xs"
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Degree
                    </label>
                    <input
                      type="text"
                      value={edu.degree}
                      onChange={(e) => updateEducationField(idx, { degree: e.target.value })}
                      className="w-full px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Major / Field
                    </label>
                    <input
                      type="text"
                      value={edu.fieldOfStudy}
                      onChange={(e) => updateEducationField(idx, { fieldOfStudy: e.target.value })}
                      className="w-full px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Start Year
                    </label>
                    <input
                      type="text"
                      value={edu.startYear}
                      onChange={(e) => updateEducationField(idx, { startYear: e.target.value })}
                      className="w-full px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      End Year
                    </label>
                    <input
                      type="text"
                      value={edu.endYear}
                      onChange={(e) => updateEducationField(idx, { endYear: e.target.value })}
                      className="w-full px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-xs"
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      GPA
                    </label>
                    <input
                      type="text"
                      value={edu.gpa || ''}
                      onChange={(e) => updateEducationField(idx, { gpa: e.target.value })}
                      placeholder="8.8/10"
                      className="w-full px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-xs"
                    />
                  </div>
                  <div className="sm:col-span-1 flex items-end justify-end">
                    <button
                      type="button"
                      onClick={() => setEducation(education.filter((e) => e.id !== edu.id))}
                      aria-label="Remove education entry"
                      className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#172554] dark:text-white">
              Experience &amp; Internships
            </h2>
            <button
              type="button"
              onClick={addExperience}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Experience
            </button>
          </div>

          {experience.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Include internships, research assistantships, or major capstone projects.
            </p>
          ) : (
            <div className="space-y-4 divide-y divide-slate-100 dark:divide-slate-800">
              {experience.map((exp, idx) => (
                <div key={exp.id} className="pt-4 first:pt-0 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={exp.title}
                      onChange={(e) => updateExperienceField(idx, { title: e.target.value })}
                      placeholder="Role Title"
                      className="px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-xs"
                    />
                    <input
                      type="text"
                      value={exp.company}
                      onChange={(e) => updateExperienceField(idx, { company: e.target.value })}
                      placeholder="Organization"
                      className="px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-xs"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={exp.startDate}
                        onChange={(e) => updateExperienceField(idx, { startDate: e.target.value })}
                        placeholder="May 2026"
                        className="w-full px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-xs"
                      />
                      <input
                        type="text"
                        value={exp.endDate}
                        onChange={(e) => updateExperienceField(idx, { endDate: e.target.value })}
                        placeholder="Jul 2026"
                        className="w-full px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setExperience(experience.filter((x) => x.id !== exp.id))}
                        aria-label="Remove experience"
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={exp.description}
                    onChange={(e) => updateExperienceField(idx, { description: e.target.value })}
                    placeholder="Key outcomes, metrics, and technologies used..."
                    className="w-full px-3 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-xs"
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#172554] dark:text-white">
            Portfolio &amp; Developer Links
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Portfolio URL
              </label>
              <input
                type="url"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://portfolio.dev"
                className="w-full px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                GitHub URL
              </label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username"
                className="w-full px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                LinkedIn URL
              </label>
              <input
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/username"
                className="w-full px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-xs"
              />
            </div>
          </div>
        </section>

        {hasVerifiedPlacement && (
          <section className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#172554] dark:text-white">
                Placement Story &amp; Permission
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                Since you have a verified Selected placement, you may optionally share a short quote
                for the SkillBridge homepage.
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Short Testimonial (Max 400 characters)
              </label>
              <textarea
                rows={3}
                maxLength={400}
                value={storyQuote}
                onChange={(e) => setStoryQuote(e.target.value)}
                placeholder="Share how SkillBridge helped you discover this role and track your hiring process..."
                className="w-full px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] text-xs"
              />
            </div>
            <label className="flex items-start gap-2.5 text-xs text-[#0F172A] dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={storyPermission}
                onChange={(e) => setStoryPermission(e.target.checked)}
                className="mt-0.5 rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB]"
              />
              <span>
                I grant SkillBridge permission to display my name, headline, placed role, company,
                and testimonial on the public homepage.
              </span>
            </label>
          </section>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-sm font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 disabled:opacity-60 transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving Profile...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </PortalLayout>
  );
}
