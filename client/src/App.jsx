import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SavedJobsProvider } from './context/SavedJobsContext';
import { SettingsProvider } from './context/SettingsContext';

import { HomePage } from './pages/HomePage';

// Code-split secondary public routes and all Admin Console modules
const JobDetailPage = lazy(() =>
  import('./pages/JobDetailPage').then((m) => ({ default: m.JobDetailPage }))
);
const CompaniesPage = lazy(() =>
  import('./pages/CompaniesPage').then((m) => ({ default: m.CompaniesPage }))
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

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </SavedJobsProvider>
        </SettingsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
