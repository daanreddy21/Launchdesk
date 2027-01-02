import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SavedJobsProvider } from './context/SavedJobsContext';
import { SettingsProvider } from './context/SettingsContext';
import { usePageMeta } from './lib/seo';

import { HomePage } from './pages/HomePage';

// Code-split secondary public routes and all Admin Console modules
const JobDetailPage = lazy(() =>
  import('./pages/JobDetailPage').then((m) => ({ default: m.JobDetailPage }))
);
const CompaniesPage = lazy(() =>
  import('./pages/CompaniesPage').then((m) => ({ default: m.CompaniesPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const AboutPage = lazy(() =>
  import('./pages/info/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('./pages/info/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/info/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/info/TermsPage').then((m) => ({ default: m.TermsPage }))
);
const DisclaimerPage = lazy(() =>
  import('./pages/info/DisclaimerPage').then((m) => ({ default: m.DisclaimerPage }))
);
const CookiePolicyPage = lazy(() =>
  import('./pages/info/CookiePolicyPage').then((m) => ({ default: m.CookiePolicyPage }))
);
const FaqPage = lazy(() =>
  import('./pages/info/FaqPage').then((m) => ({ default: m.FaqPage }))
);
const ReportJobPage = lazy(() =>
  import('./pages/info/ReportJobPage').then((m) => ({ default: m.ReportJobPage }))
);
const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminJobsPage = lazy(() =>
  import('./pages/admin/AdminJobsPage').then((m) => ({ default: m.AdminJobsPage }))
);
const AdminJobEditorPage = lazy(() =>
  import('./pages/admin/AdminJobEditorPage').then((m) => ({ default: m.AdminJobEditorPage }))
);
const AdminCompaniesPage = lazy(() =>
  import('./pages/admin/AdminCompaniesPage').then((m) => ({ default: m.AdminCompaniesPage }))
);
const AdminAnalyticsPage = lazy(() =>
  import('./pages/admin/AdminAnalyticsPage').then((m) => ({ default: m.AdminAnalyticsPage }))
);
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);
const AdminReportsPage = lazy(() =>
  import('./pages/admin/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage }))
);

function RouteFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-sm text-[#64748B]">
      Loading...
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  usePageMeta({ noindex: true });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-sm text-[#64748B]">
        Loading admin console...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SettingsProvider>
          <SavedJobsProvider>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                {/* Public Job Seeker Experience */}
                <Route path="/" element={<HomePage />} />
                <Route path="/jobs/:id" element={<JobDetailPage />} />
                <Route path="/companies" element={<CompaniesPage />} />
                <Route path="/alerts" element={<Navigate to="/contact" replace />} />

                {/* Public Information & Legal Pages */}
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/disclaimer" element={<DisclaimerPage />} />
                <Route path="/cookie-policy" element={<CookiePolicyPage />} />
                <Route path="/faq" element={<FaqPage />} />
                <Route path="/report-job" element={<ReportJobPage />} />

                {/* Admin Authentication */}
                <Route path="/admin/login" element={<AdminLoginPage />} />

                {/* Protected Admin Console */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/jobs"
                  element={
                    <ProtectedRoute>
                      <AdminJobsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/jobs/new"
                  element={
                    <ProtectedRoute>
                      <AdminJobEditorPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/jobs/:id/edit"
                  element={
                    <ProtectedRoute>
                      <AdminJobEditorPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/companies"
                  element={
                    <ProtectedRoute>
                      <AdminCompaniesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/analytics"
                  element={
                    <ProtectedRoute>
                      <AdminAnalyticsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/settings"
                  element={
                    <ProtectedRoute>
                      <AdminSettingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/reports"
                  element={
                    <ProtectedRoute>
                      <AdminReportsPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </SavedJobsProvider>
        </SettingsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
