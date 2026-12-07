import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured } from '../../lib/supabaseClient';
import { SetupRequiredNotice } from '../admin/AdminGuard';
import { Card, LoadingState } from '../ui/Display';
import { Button } from '../ui/Button';

export function StaffAccessDenied({
  title = 'Access Restricted',
  message = 'You do not have the required permission to view or perform this operation.',
}) {
  return (
    <Card className="p-8 max-w-lg mx-auto my-10 text-center space-y-4 border-ed-border-strong">
      <div className="w-12 h-12 mx-auto rounded-full bg-ed-error/15 border border-ed-error/40 flex items-center justify-center text-ed-error">
        <ShieldAlert className="w-6 h-6" />
      </div>
      <div className="space-y-1">
        <h2 className="font-serif text-2xl text-ed-primary">{title}</h2>
        <p className="text-sm text-ed-secondary">{message}</p>
      </div>
      <div className="flex justify-center gap-3 pt-2">
        <Link to="/staff/dashboard">
          <Button variant="secondary" size="sm">Back to Dashboard</Button>
        </Link>
        <Link to="/staff/profile">
          <Button variant="ghost" size="sm">View My Permissions</Button>
        </Link>
      </div>
    </Card>
  );
}

/**
 * Protects all /staff/* routes. Strictly enforces active 'staff' role from database-loaded identity.
 * Customers, suspended accounts, and unauthenticated visitors are denied access.
 */
export function StaffProtectedRoute() {
  const { session, role, profile, isStaff, loading, signOut } = useAuth();
  const location = useLocation();

  if (!isSupabaseConfigured) {
    return <SetupRequiredNotice />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-ed-canvas flex items-center justify-center">
        <LoadingState label="Verifying staff credentials & permissions..." />
      </div>
    );
  }

  if (!session) {
    return <Navigate to={`/staff/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (!profile?.is_active) {
    return (
      <div className="min-h-screen bg-ed-canvas ed-atmosphere flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center space-y-4 border-ed-border-strong">
          <Lock className="w-10 h-10 mx-auto text-ed-error" />
          <h1 className="font-serif text-2xl text-ed-primary">Account Suspended or Inactive</h1>
          <p className="text-sm text-ed-secondary">
            Your staff access is currently deactivated. Please contact an SR Clothing Administrator.
          </p>
          <div className="flex justify-center gap-3">
            <Button variant="primary" size="sm" onClick={signOut}>
              Sign Out
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!isStaff) {
    if (role === 'admin') {
      return (
        <div className="min-h-screen bg-ed-canvas ed-atmosphere flex items-center justify-center p-4">
          <Card className="max-w-md w-full p-8 text-center space-y-4 border-ed-border-strong">
            <ShieldAlert className="w-10 h-10 mx-auto text-ed-accent-light" />
            <h1 className="font-serif text-2xl text-ed-primary">Administrator Session Active</h1>
            <p className="text-sm text-ed-secondary">
              You are signed in as an Administrator. Manage staff accounts, templates, and tasks in the Admin Panel.
            </p>
            <div className="flex justify-center gap-3">
              <a
                href={`${import.meta.env.VITE_ADMIN_PORTAL_URL?.trim() || 'http://localhost:5174'}/admin/staff`}
                target="_blank"
                rel="noreferrer"
              >
                <Button variant="primary" size="sm">Open Admin Portal</Button>
              </a>
              <Button variant="secondary" size="sm" onClick={signOut}>Sign Out</Button>
            </div>
          </Card>
        </div>
      );
    }

    return <Navigate to="/staff/login" replace />;
  }

  return <Outlet />;
}

/**
 * Route-level & action-level permission gate paired with PostgreSQL RLS enforcement.
 */
export function PermissionGate({ anyOf, children, fallback = null, showDeniedPage = false }) {
  const { hasPermission } = useAuth();
  if (hasPermission(anyOf)) {
    return children;
  }
  if (showDeniedPage) {
    return <StaffAccessDenied />;
  }
  return fallback;
}
