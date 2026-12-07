import { useState } from 'react';
import { KeyRound, ShieldCheck, UserCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ALL_STAFF_PERMISSIONS } from '../../utils/permissions';
import { Badge, Card, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/FormControls';

export function StaffProfilePage() {
  const { user, profile, role, staffTemplates, permissions, updateProfile, updatePassword } = useAuth();
  const toast = useToast();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const permLabels = new Map(ALL_STAFF_PERMISSIONS.map((p) => [p.key, p]));

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        avatar_url: avatarUrl.trim() || null,
      });
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated securely.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Staff Profile & Access"
        description="Update permitted personal contact details, manage password security, and inspect active permissions."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <UserCircle className="w-5 h-5 text-ed-accent-light" />
            <h2 className="font-serif text-xl text-ed-primary">Personal Information</h2>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <Input label="Email Address (Read-Only)" value={profile?.email || user?.email || ''} disabled />
            <Input
              label="Full Name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <Input
              label="Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 ..."
            />
            <Input
              label="Profile Image URL"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://..."
            />
            <div className="pt-1">
              <Button type="submit" variant="primary" loading={savingProfile}>
                Save Personal Details
              </Button>
            </div>
          </form>
        </Card>

        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-ed-accent-light" />
                <h2 className="font-serif text-xl text-ed-primary">Assigned Role &amp; Permissions</h2>
              </div>
              <Badge tone={profile?.is_active ? 'success' : 'danger'}>
                {profile?.is_active ? 'Active' : 'Suspended'}
              </Badge>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <Badge tone="gold">{(role || 'staff').toUpperCase()}</Badge>
              {staffTemplates.map((t) => (
                <Badge key={t.id} tone="neutral">{t.name}</Badge>
              ))}
            </div>

            <div className="border-t border-ed-border pt-3 space-y-2 max-h-60 overflow-y-auto">
              {permissions.length === 0 ? (
                <p className="text-xs text-ed-muted">No active operational permissions assigned.</p>
              ) : (
                permissions.map((key) => {
                  const meta = permLabels.get(key);
                  return (
                    <div key={key} className="flex items-start justify-between gap-2 text-xs py-1">
                      <div>
                        <div className="font-medium text-ed-primary">{meta?.label || key}</div>
                        {meta?.description && <div className="text-ed-muted">{meta.description}</div>}
                      </div>
                      <Badge tone="neutral">{key}</Badge>
                    </div>
                  );
                })
              )}
            </div>
            <p className="text-[11px] text-ed-muted">
              Role templates, permission overrides, and activation status are controlled exclusively by an Administrator.
            </p>
          </Card>

          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-ed-accent-light" />
              <h2 className="font-serif text-xl text-ed-primary">Update Password</h2>
            </div>
            <form onSubmit={handlePasswordChange} className="space-y-3">
              <Input
                label="New Password"
                type="password"
                minLength={6}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <Input
                label="Confirm New Password"
                type="password"
                minLength={6}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              <Button type="submit" variant="secondary" loading={savingPassword}>
                Change Password
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
