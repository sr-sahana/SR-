import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { EditorialButton } from '../../components/storefront/EditorialPrimitives';

export function CustomerLoginPage() {
  const { signInCustomer } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/account';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signInCustomer(email.trim(), password);
      toast.success('Signed in to SR Clothing.');
      navigate(redirect, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div className="rounded-[24px] bg-ed-surface border border-ed-border p-6 sm:p-8 space-y-6 shadow-ed">
        <div className="text-center space-y-1">
          <p className="text-xs uppercase tracking-[0.2em] text-ed-accent-light">Welcome Back</p>
          <h1 className="font-serif text-3xl text-ed-primary">Sign In</h1>
          <p className="text-xs text-ed-muted">Access your orders, saved addresses, and wishlist.</p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-ed-error/10 border border-ed-error/40 text-xs text-ed-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs text-ed-muted mb-1">Email Address</label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="login-pass" className="text-xs text-ed-muted">Password</label>
              <Link to="/forgot-password" className="text-xs text-ed-accent-light hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              id="login-pass"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
            />
          </div>
          <EditorialButton type="submit" variant="primary" size="lg" loading={loading} className="w-full">
            Sign In
          </EditorialButton>
        </form>

        <p className="text-center text-xs text-ed-secondary">
          New to SR Clothing?{' '}
          <Link to={`/register?redirect=${encodeURIComponent(redirect)}`} className="text-ed-accent-light hover:underline font-medium">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function CustomerRegisterPage() {
  const { signUpCustomer } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/account';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmationNotice, setConfirmationNotice] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      const data = await signUpCustomer({ email: email.trim(), password, fullName: fullName.trim() });
      if (data.session) {
        toast.success('Account created. Welcome to SR Clothing.');
        navigate(redirect, { replace: true });
      } else {
        setConfirmationNotice(true);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div className="rounded-[24px] bg-ed-surface border border-ed-border p-6 sm:p-8 space-y-6 shadow-ed">
        <div className="text-center space-y-1">
          <p className="text-xs uppercase tracking-[0.2em] text-ed-accent-light">Join SR Clothing</p>
          <h1 className="font-serif text-3xl text-ed-primary">Create Account</h1>
          <p className="text-xs text-ed-muted">Track orders, manage addresses, and save curated pieces.</p>
        </div>

        {confirmationNotice ? (
          <div className="p-4 rounded-2xl bg-ed-surface-raised border border-ed-border-strong text-sm text-ed-secondary space-y-2 text-center">
            <p className="text-ed-primary font-medium">Check your email to confirm registration</p>
            <p className="text-xs text-ed-muted">
              Once confirmed, sign in with your email and password to access your account.
            </p>
            <Link to="/login" className="inline-block text-xs text-ed-accent-light underline pt-1">
              Go to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-ed-error/10 border border-ed-error/40 text-xs text-ed-error" role="alert">
                {error}
              </div>
            )}
            <div>
              <label htmlFor="reg-name" className="block text-xs text-ed-muted mb-1">Full Name</label>
              <input
                id="reg-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
              />
            </div>
            <div>
              <label htmlFor="reg-email" className="block text-xs text-ed-muted mb-1">Email Address</label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
              />
            </div>
            <div>
              <label htmlFor="reg-pass" className="block text-xs text-ed-muted mb-1">Password (min 6 characters)</label>
              <input
                id="reg-pass"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
              />
            </div>
            <EditorialButton type="submit" variant="primary" size="lg" loading={loading} className="w-full">
              Create Account
            </EditorialButton>
          </form>
        )}

        <p className="text-center text-xs text-ed-secondary">
          Already have an account?{' '}
          <Link to={`/login?redirect=${encodeURIComponent(redirect)}`} className="text-ed-accent-light hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div className="rounded-[24px] bg-ed-surface border border-ed-border p-6 sm:p-8 space-y-5 shadow-ed">
        <h1 className="font-serif text-3xl text-ed-primary text-center">Reset Password</h1>
        {sent ? (
          <div className="p-4 rounded-xl bg-ed-surface-raised border border-ed-border text-xs text-ed-secondary text-center space-y-2">
            <p className="text-ed-primary font-medium">Reset link sent</p>
            <p>If an account exists for {email}, check your inbox for password recovery instructions.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <p className="text-xs text-ed-error">{error}</p>}
            <div>
              <label htmlFor="fp-email" className="block text-xs text-ed-muted mb-1">Registered Email</label>
              <input
                id="fp-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
              />
            </div>
            <EditorialButton type="submit" variant="primary" size="lg" loading={loading} className="w-full">
              Send Reset Link
            </EditorialButton>
          </form>
        )}
        <div className="text-center">
          <Link to="/login" className="text-xs text-ed-accent-light hover:underline">Back to Sign In</Link>
        </div>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const { updatePassword } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await updatePassword(password);
      toast.success('Password updated successfully.');
      navigate('/account', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div className="rounded-[24px] bg-ed-surface border border-ed-border p-6 sm:p-8 space-y-5 shadow-ed">
        <h1 className="font-serif text-3xl text-ed-primary text-center">Set New Password</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <p className="text-xs text-ed-error">{error}</p>}
          <div>
            <label htmlFor="rp-pass" className="block text-xs text-ed-muted mb-1">New Password</label>
            <input
              id="rp-pass"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
            />
          </div>
          <EditorialButton type="submit" variant="primary" size="lg" loading={loading} className="w-full">
            Update Password
          </EditorialButton>
        </form>
      </div>
    </div>
  );
}
