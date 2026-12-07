import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured } from '../../lib/supabaseClient';
import { LoadingState, Card } from '../ui/Display';
import { Database, AlertTriangle } from 'lucide-react';

export function SetupRequiredNotice() {
  return (
    <div className="min-h-screen bg-ed-canvas ed-atmosphere text-ed-primary flex items-center justify-center p-6">
      <Card className="max-w-xl w-full p-8 border-ed-border-strong">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-full bg-[#F4F0E9] p-1.5 border border-ed-border-strong">
            <img src="/sr-logo.png" alt="SR Clothing" className="w-full h-full object-contain" />
          </div>
          <div>
            <h1 className="font-serif text-2xl text-ed-primary">SR Clothing — Setup Required</h1>
            <p className="text-xs uppercase tracking-widest text-ed-accent-light">Supabase Environment Pending</p>
          </div>
        </div>
        <div className="rounded-xl bg-ed-warning/10 border border-ed-warning/40 p-4 flex gap-3 text-sm text-ed-primary mb-5">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-ed-warning" />
          <div>
            <p className="font-semibold">Supabase credentials are not configured yet.</p>
            <p className="mt-1 text-xs text-ed-secondary">
              Frontend database operations require <code>VITE_SUPABASE_URL</code> and{' '}
              <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> in <code>.env.local</code>, and manual execution of{' '}
              <code>database_setup.sql</code> in the Supabase SQL Editor.
            </p>
          </div>
        </div>
        <ol className="text-sm text-ed-secondary space-y-2 list-decimal list-inside">
          <li>Open your Supabase project SQL Editor and run <code>database_setup.sql</code>.</li>
          <li>Create an Admin user in Authentication → Users and run the Section 32 SQL bootstrap.</li>
          <li>Copy <code>.env.example</code> to <code>.env.local</code> with your Supabase URL &amp; publishable key.</li>
          <li>Restart the Vite dev server and sign in at <code>/admin/login</code>.</li>
        </ol>
        <div className="mt-6 flex items-center gap-2 text-xs text-ed-muted">
          <Database className="w-4 h-4 text-ed-accent" />
          <span>See <code>MANUAL_SUPABASE_SETUP.md</code> for full step-by-step instructions.</span>
        </div>
      </Card>
    </div>
  );
}

export function AdminGuard() {
  const { isAdmin, loading } = useAuth();

  if (!isSupabaseConfigured) {
    return <SetupRequiredNotice />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-ed-canvas flex items-center justify-center">
        <LoadingState label="Verifying administrator session..." />
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  return <Outlet />;
}
