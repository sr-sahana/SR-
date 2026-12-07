import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Briefcase } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured } from '../../lib/supabaseClient';
import { SetupRequiredNotice } from '../../components/admin/AdminGuard';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/FormControls';

export function StaffLoginPage() {
  const { isStaff, isAdmin, signInStaff } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/staff/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isSupabaseConfigured) {
    return <SetupRequiredNotice />;
  }

  if (isStaff) {
    return <Navigate to={redirect} replace />;
  }

  if (isAdmin) {
    const adminUrl = `${import.meta.env.VITE_ADMIN_PORTAL_URL?.trim() || 'http://localhost:5174'}/admin/staff`;
    return (
      <div className="min-h-screen bg-ed-canvas ed-atmosphere flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-[24px] bg-ed-surface border border-ed-border-strong shadow-ed p-8 text-center space-y-4">
          <h1 className="font-serif text-2xl text-ed-primary">Administrator Session Active</h1>
          <p className="text-sm text-ed-secondary">
            This portal (port 5175) is for Staff members. Use the Admin Portal on port 5174 for Administrator access.
          </p>
          <a
            href={adminUrl}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl ed-gold-gradient text-ed-canvas text-sm font-semibold"
          >
            Open Admin Portal
          </a>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await signInStaff(email.trim(), password);
      navigate(redirect, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in to Staff Portal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-ed-canvas ed-atmosphere flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[24px] bg-ed-surface border border-ed-border-strong shadow-ed overflow-hidden">
        <div className="bg-ed-canvas-soft px-8 pt-8 pb-6 text-center border-b border-ed-border">
          <div className="w-20 h-20 mx-auto rounded-full bg-[#F4F0E9] p-2.5 border border-ed-border-strong mb-3">
            <img
              src="/sr-logo.png"
              alt="SR Clothing Monogram"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="font-serif text-2xl text-ed-primary">SR Clothing Staff</h1>
          <p className="text-xs uppercase tracking-[0.2em] text-ed-accent-light mt-1">
            Operations &amp; Fulfillment Workspace
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {error && (
            <div className="rounded-xl bg-ed-error/10 border border-ed-error/40 px-3.5 py-2.5 text-xs text-ed-error" role="alert">
              {error}
            </div>
          )}

          <Input
            label="Staff Email"
            type="email"
            autoComplete="email"
            required
            placeholder="staff@srclothing.example"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="staff-login-pass" className="text-xs font-medium uppercase tracking-wider text-ed-secondary">
                Password <span className="text-ed-accent-light">*</span>
              </label>
              <Link to="/forgot-password" className="text-xs text-ed-accent-light hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              id="staff-login-pass"
              type="password"
              autoComplete="current-password"
              required
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-ed-border bg-ed-surface-raised px-3.5 py-2 text-sm text-ed-primary placeholder:text-ed-muted focus:outline-none focus:ring-2 focus:ring-ed-accent/40 focus:border-ed-accent transition"
            />
          </div>

          <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
            <Briefcase className="w-4 h-4" />
            Sign In to Staff Panel
          </Button>

          <p className="text-[11px] text-center text-ed-muted">
            Access, module visibility, and operations are strictly enforced by Supabase Auth and PostgreSQL RBAC.
          </p>
        </form>
      </div>
    </div>
  );
}
