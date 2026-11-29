import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { ToastProvider } from './context/ToastContext.tsx';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.tsx';
import { AdminUserManagementPage } from './pages/admin/AdminUserManagementPage.tsx';
import { AnalyticsPage } from './pages/AnalyticsPage.tsx';
import { JobDetailsPage } from './pages/JobDetailsPage.tsx';
import { JobsListingPage } from './pages/JobsListingPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { PublicInfoPage } from './pages/PublicInfoPage.tsx';
import { ApplicantManagementPage } from './pages/recruiter/ApplicantManagementPage.tsx';
import { PostJobPage } from './pages/recruiter/PostJobPage.tsx';
import { RecruiterDashboardPage } from './pages/recruiter/RecruiterDashboardPage.tsx';
import { RecruiterProfilePage } from './pages/recruiter/RecruiterProfilePage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { ApplicationTrackingPage } from './pages/student/ApplicationTrackingPage.tsx';
import { ResumeManagementPage } from './pages/student/ResumeManagementPage.tsx';
import { SavedJobsPage } from './pages/student/SavedJobsPage.tsx';
import { StudentDashboardPage } from './pages/student/StudentDashboardPage.tsx';
import { StudentProfilePage } from './pages/student/StudentProfilePage.tsx';

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/jobs" element={<JobsListingPage defaultJobType="All" />} />
              <Route path="/internships" element={<JobsListingPage defaultJobType="Internship" />} />
              <Route path="/jobs/:id" element={<JobDetailsPage />} />
              <Route path="/about" element={<PublicInfoPage topic="about" />} />
              <Route path="/contact" element={<PublicInfoPage topic="contact" />} />
              <Route path="/privacy" element={<PublicInfoPage topic="privacy" />} />
              <Route path="/terms" element={<PublicInfoPage topic="terms" />} />

              <Route
                path="/student/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <StudentDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/profile"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <StudentProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/resume"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <ResumeManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/applications"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <ApplicationTrackingPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/saved"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <SavedJobsPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/recruiter/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['recruiter']}>
                    <RecruiterDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/recruiter/profile"
                element={
                  <ProtectedRoute allowedRoles={['recruiter']}>
                    <RecruiterProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/recruiter/post-job"
                element={
                  <ProtectedRoute allowedRoles={['recruiter']}>
                    <PostJobPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/recruiter/jobs/:id/edit"
                element={
                  <ProtectedRoute allowedRoles={['recruiter']}>
                    <PostJobPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/recruiter/applicants"
                element={
                  <ProtectedRoute allowedRoles={['recruiter']}>
                    <ApplicantManagementPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                    <AdminUserManagementPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/analytics"
                element={
                  <ProtectedRoute allowedRoles={['student', 'recruiter', 'admin', 'super_admin']}>
                    <AnalyticsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute allowedRoles={['student', 'recruiter', 'admin', 'super_admin']}>
                    <SettingsPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
