import { ArrowRight, CheckCircle2, Mail, MapPin, ShieldCheck } from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicFooter } from '../components/PublicFooter.tsx';
import { PublicHeader } from '../components/PublicHeader.tsx';

export type PublicInfoTopic = 'about' | 'contact' | 'privacy' | 'terms';

interface PublicInfoPageProps {
  topic: PublicInfoTopic;
}

export function PublicInfoPage({ topic }: PublicInfoPageProps) {
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState('');

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (senderName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setFormError('Please enter a message of at least 10 characters.');
      return;
    }
    setFormError('');
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100">
      <PublicHeader />

      <main className="flex-1">
        {topic === 'about' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
            <div className="border-b border-[#E2E8F0] dark:border-slate-800 pb-8">
              <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                About SkillBridge
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#172554] dark:text-white">
                Structured career infrastructure for students and hiring teams
              </h1>
              <p className="mt-4 text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
                SkillBridge connects university students, recent graduates, and early-career
                candidates with verified recruiters through transparent workflows, moderated job
                postings, and real-time application stage tracking.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-6">
                <h2 className="text-base font-bold text-[#172554] dark:text-white">
                  Built for Candidates
                </h2>
                <p className="mt-2 text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                  Students maintain a single verified profile, upload PDF or DOCX resumes, filter
                  openings by skill compatibility, and follow every decision from submission to
                  selection without uncertainty.
                </p>
              </div>

              <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-6">
                <h2 className="text-base font-bold text-[#172554] dark:text-white">
                  Built for Recruiters &amp; Placement Teams
                </h2>
                <p className="mt-2 text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                  Employers undergo verification before listings appear publicly. Recruiter teams
                  manage job lifecycles, inspect structured candidate records, and advance hiring
                  stages from one console.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/jobs"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-sm font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 transition-colors"
              >
                Explore Opportunities
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/register"
                className="px-5 py-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-sm font-semibold text-[#172554] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-900 transition-colors"
              >
                Create Account
              </Link>
            </div>
          </div>
        )}

        {topic === 'contact' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
              <div className="md:col-span-5 space-y-5">
                <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                  Contact SkillBridge
                </p>
                <h1 className="text-3xl font-bold tracking-tight text-[#172554] dark:text-white">
                  Reach our platform and placement team
                </h1>
                <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                  Questions about campus partnerships, recruiter verification, or student account
                  support? Send a message and our team will follow up by email.
                </p>

                <div className="pt-4 space-y-3 text-sm text-[#0F172A] dark:text-slate-200 border-t border-[#E2E8F0] dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-[#2563EB]" />
                    <span>support@skillbridge.edu</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-[#2563EB]" />
                    <span>Campus &amp; Early-Career Recruiting Operations</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
                    <span>Recruiter verification inquiries reviewed within 1–2 business days</span>
                  </div>
                </div>
              </div>

              <div className="md:col-span-7 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-6">
                {submitted ? (
                  <div className="py-8 text-center space-y-3">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                    <h2 className="text-lg font-bold text-[#172554] dark:text-white">
                      Inquiry Received
                    </h2>
                    <p className="text-sm text-[#64748B] dark:text-slate-300 max-w-md mx-auto">
                      Thank you, {senderName}. Your message regarding{' '}
                      {organization ? `${organization}` : 'SkillBridge'} has been recorded for
                      follow-up at {senderEmail}.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setMessage('');
                      }}
                      className="mt-2 px-4 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-[#172554] dark:text-white"
                    >
                      Send Another Inquiry
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="space-y-4">
                    <h2 className="text-base font-bold text-[#172554] dark:text-white">
                      Send a Message
                    </h2>
                    {formError && (
                      <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                        {formError}
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="contact-name"
                          className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
                        >
                          Full Name
                        </label>
                        <input
                          id="contact-name"
                          type="text"
                          required
                          value={senderName}
                          onChange={(e) => setSenderName(e.target.value)}
                          placeholder="Your name"
                          className="w-full px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:border-[#2563EB]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="contact-email"
                          className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
                        >
                          Email Address
                        </label>
                        <input
                          id="contact-email"
                          type="email"
                          required
                          value={senderEmail}
                          onChange={(e) => setSenderEmail(e.target.value)}
                          placeholder="you@domain.com"
                          className="w-full px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:border-[#2563EB]"
                        />
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="contact-org"
                        className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
                      >
                        Institution or Company (Optional)
                      </label>
                      <input
                        id="contact-org"
                        type="text"
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="University or organization name"
                        className="w-full px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-msg"
                        className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
                      >
                        Message
                      </label>
                      <textarea
                        id="contact-msg"
                        rows={4}
                        required
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="How can we assist you?"
                        className="w-full px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#172554] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1E3A8A] dark:hover:bg-blue-500 transition-colors"
                    >
                      Submit Inquiry
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}

        {topic === 'privacy' && (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
            <h1 className="text-3xl font-bold tracking-tight text-[#172554] dark:text-white">
              Privacy Policy
            </h1>
            <p className="text-sm text-[#64748B] dark:text-slate-400">
              SkillBridge handles candidate profiles, uploaded resumes, and recruiter records under
              strict role-based access control.
            </p>
            <div className="space-y-5 text-sm text-[#0F172A] dark:text-slate-300 leading-relaxed">
              <section className="space-y-1.5">
                <h2 className="text-base font-bold text-[#172554] dark:text-white">
                  1. Candidate Profile &amp; Resume Data
                </h2>
                <p>
                  Resumes and academic details uploaded by students are stored securely and shared
                  only with recruiters for roles the student actively applies to, or when profile
                  visibility is enabled in Account Settings.
                </p>
              </section>
              <section className="space-y-1.5">
                <h2 className="text-base font-bold text-[#172554] dark:text-white">
                  2. Placement Stories &amp; Testimonials
                </h2>
                <p>
                  SkillBridge never publishes student placement details or testimonials without
                  explicit candidate consent in the Student Profile workspace.
                </p>
              </section>
              <section className="space-y-1.5">
                <h2 className="text-base font-bold text-[#172554] dark:text-white">
                  3. Security &amp; Authentication
                </h2>
                <p>
                  Passwords are hashed using bcrypt and sessions use signed JSON Web Tokens. You
                  may withdraw pending applications or remove uploaded resume documents at any time.
                </p>
              </section>
            </div>
          </div>
        )}

        {topic === 'terms' && (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
            <h1 className="text-3xl font-bold tracking-tight text-[#172554] dark:text-white">
              Terms and Conditions
            </h1>
            <p className="text-sm text-[#64748B] dark:text-slate-400">
              Platform guidelines governing student applications, recruiter verification, and job
              moderation on SkillBridge.
            </p>
            <div className="space-y-5 text-sm text-[#0F172A] dark:text-slate-300 leading-relaxed">
              <section className="space-y-1.5">
                <h2 className="text-base font-bold text-[#172554] dark:text-white">
                  1. Authentic Information
                </h2>
                <p>
                  Students and recruiters agree to maintain accurate academic credentials,
                  organization identities, and compensation details on all submitted records.
                </p>
              </section>
              <section className="space-y-1.5">
                <h2 className="text-base font-bold text-[#172554] dark:text-white">
                  2. Job Moderation &amp; Verification
                </h2>
                <p>
                  Unverified recruiter postings enter administrative moderation before becoming
                  visible to students. Administrators reserve the right to suspend accounts or
                  remove misleading opportunities.
                </p>
              </section>
              <section className="space-y-1.5">
                <h2 className="text-base font-bold text-[#172554] dark:text-white">
                  3. Equal Opportunity Recruiting
                </h2>
                <p>
                  All opportunities published on SkillBridge must comply with fair, transparent, and
                  non-discriminatory hiring standards.
                </p>
              </section>
            </div>
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
