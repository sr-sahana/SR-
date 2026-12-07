import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured } from '../../lib/supabaseClient';
import { SetupRequiredNotice } from '../../components/admin/AdminGuard';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/FormControls';

export function AdminLoginPage() {
  const { isAdmin, signInAdmin, requestPasswordReset } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('login');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (!isSupabaseConfigured) {
    return <SetupRequiredNotice />;
  }

  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      if (mode === 'reset') {
        await requestPasswordReset(email.trim());
        setNotice('Password recovery link sent. Check your inbox and follow the instructions.');
      } else {
        await signInAdmin(email.trim(), password);
        navigate('/admin', { replace: true });
      }
    } catch (err) {
      setError(err.message || (mode === 'reset' ? 'Unable to send recovery email.' : 'Unable to sign in.'));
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
          <h1 className="font-serif text-2xl text-ed-primary">SR Clothing Admin</h1>
          <p className="text-xs uppercase tracking-[0.2em] text-ed-accent-light mt-1">
            Authorized Store Management
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {error && (
            <div className="rounded-xl bg-ed-error/10 border border-ed-error/40 px-3.5 py-2.5 text-xs text-ed-error" role="alert">
              {error}
            </div>
          )}

          {notice && (
            <div className="rounded-xl bg-ed-success/10 border border-ed-success/40 px-3.5 py-2.5 text-xs text-ed-success" role="status">
              {notice}
            </div>
          )}

          <Input
            label="Administrator Email"
            type="email"
            autoComplete="email"
            required
            placeholder="admin@srclothing.example"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          {mode === 'login' && (
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}

          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => {
                setError('');
                setNotice('');
                setMode((prev) => (prev === 'login' ? 'reset' : 'login'));
              }}
              className="text-xs text-ed-accent-light hover:underline"
            >
              {mode === 'login' ? 'Forgot password?' : 'Back to Admin Login'}
            </button>
          </div>

          <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
            {mode === 'reset' ? <Mail className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            {mode === 'reset' ? 'Send Recovery Link' : 'Sign In to Admin Panel'}
          </Button>

          <p className="text-[11px] text-center text-ed-muted">
            Role verification is enforced by Supabase Auth and PostgreSQL Row Level Security.
          </p>
        </form>
      </div>
    </div>
  );
}
