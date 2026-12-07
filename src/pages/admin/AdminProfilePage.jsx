import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../lib/formatters';
import { Badge, Card, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/FormControls';

/**
 * AdminProfilePage lets an authenticated administrator update personal profile fields
 * and rotate their account password inside the Admin Portal.
 */
export function AdminProfilePage() {
  const { user, profile, role, updateProfile, updatePassword } = useAuth();
  const toast = useToast();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setFullName(profile?.full_name || '');
    setPhone(profile?.phone || '');
  }, [profile]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error('Full name is required.');
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
      });
      toast.success('Administrator profile updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Password confirmation does not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="My Profile"
        description="Manage your administrator account details, contact number, and password."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6 space-y-5 lg:col-span-1">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-ed-accent/15 border border-ed-accent/30 flex items-center justify-center text-ed-accent-light">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-ed-primary truncate">
                {profile?.full_name || 'Administrator'}
              </div>
              <div className="text-xs text-ed-muted truncate">{user?.email || '—'}</div>
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-ed-border text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-ed-muted uppercase tracking-[0.14em]">Role</span>
              <Badge tone="accent" className="uppercase">{role || 'admin'}</Badge>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ed-muted uppercase tracking-[0.14em]">Account Status</span>
              <Badge tone={profile?.is_active !== false ? 'success' : 'error'}>
                {profile?.is_active !== false ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ed-muted uppercase tracking-[0.14em]">Last Sign In</span>
              <span className="text-ed-secondary tabular-nums">
                {user?.last_sign_in_at ? formatDate(user.last_sign_in_at) : 'Current session'}
              </span>
            </div>
          </div>

          <div className="rounded-lg bg-ed-surface-raised/60 border border-ed-border p-3 text-xs text-ed-muted flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-ed-accent-light shrink-0 mt-0.5" />
            <span>
              Role changes and permission revocation are enforced via Supabase Row Level Security.
            </span>
          </div>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6">
            <h2 className="font-serif text-lg text-ed-primary mb-4">Profile Details</h2>
            <form onSubmit={handleProfileSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full name"
                  required
                />
                <Input
                  label="Phone Number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                />
              </div>
              <Input
                label="Email Address"
                type="email"
                value={user?.email || ''}
                disabled
                hint="Email changes are managed directly through Supabase Auth."
              />
              <div className="flex justify-end">
                <Button type="submit" variant="primary" loading={savingProfile}>
                  Save Profile
                </Button>
              </div>
            </form>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <KeyRound className="w-4 h-4 text-ed-accent-light" />
              <h2 className="font-serif text-lg text-ed-primary">Change Password</h2>
            </div>
            <form onSubmit={handlePasswordSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="New Password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  required
                />
                <Input
                  label="Confirm New Password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  required
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" variant="secondary" loading={savingPassword}>
                  <Lock className="w-4 h-4" />
                  Update Password
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}

/**
 * AdminResetPasswordPage handles Supabase recovery links routed to /reset-password
 * on the Admin Portal origin.
 */
export function AdminResetPasswordPage() {
  const { session, loading, updatePassword } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await updatePassword(newPassword);
      setDone(true);
      toast.success('Password updated. You can now sign in.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-ed-canvas ed-atmosphere flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="text-xs uppercase tracking-[0.28em] text-ed-accent-light">SR Clothing</div>
          <h1 className="font-serif text-3xl text-ed-primary">Set New Admin Password</h1>
          <p className="text-sm text-ed-muted">Complete your password recovery to access the Admin Portal.</p>
        </div>

        <Card className="p-6 space-y-4">
          {loading ? (
            <p className="text-sm text-ed-muted text-center py-4">Verifying recovery session...</p>
          ) : done ? (
            <div className="space-y-4 text-center">
              <p className="text-sm text-ed-success">Your administrator password has been updated.</p>
              <Button variant="primary" className="w-full" onClick={() => navigate('/admin/login', { replace: true })}>
                Continue to Admin Login
              </Button>
            </div>
          ) : !session ? (
            <div className="space-y-4 text-center">
              <p className="text-sm text-ed-muted">
                This recovery link is missing an active session or has expired.
              </p>
              <Link
                to="/admin/login"
                className="inline-flex items-center justify-center w-full px-4 py-2.5 rounded-lg bg-ed-accent text-ed-canvas text-sm font-semibold hover:bg-ed-accent-light transition"
              >
                Return to Admin Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-ed-error/10 border border-ed-error/30 text-sm text-ed-error">
                  {error}
                </div>
              )}
              <Input
                label="New Password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                required
              />
              <Input
                label="Confirm New Password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                required
              />
              <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
                <Lock className="w-4 h-4" />
                Save New Password
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
