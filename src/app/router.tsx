import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '@/features/auth/context/AuthContext';
import { AppLayout } from './layout/AppLayout';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { SignupPage } from '@/features/auth/pages/SignupPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { IncidentsPage } from '@/features/incidents/pages/IncidentsPage';
import { IncidentDetailPage } from '@/features/incidents/pages/IncidentDetailPage';
import { TeamsPage } from '@/features/teams/pages/TeamsPage';
import { ServicesPage } from '@/features/services/pages/ServicesPage';
import { SlaRulesPage } from '@/features/sla/pages/SlaRulesPage';
import { NotificationsPage } from '@/features/notifications/pages/NotificationsPage';
import { AuditPage } from '@/features/audit/pages/AuditPage';
import { UsersPage } from '@/features/users/pages/UsersPage';
import { ProfilePage } from '@/features/users/pages/ProfilePage';
import { RoleGuard } from '@/shared/components/RoleGuard';
import type { ReactNode } from 'react';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading...</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/incidents" element={<IncidentsPage />} />
        <Route path="/incidents/:id" element={<IncidentDetailPage />} />
        <Route path="/teams" element={<TeamsPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/sla-rules" element={<SlaRulesPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route
          path="/audit"
          element={
            <RoleGuard
              allowedRoles={['INCIDENT_MANAGER', 'ADMIN']}
              fallback={<Navigate to="/incidents" replace />}
            >
              <AuditPage />
            </RoleGuard>
          }
        />
        <Route path="/users" element={<UsersPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/incidents" replace />} />
    </Routes>
  );
}
