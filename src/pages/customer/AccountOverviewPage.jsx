import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useWishlist } from '../../context/WishlistContext';
import { storefrontService } from '../../services/storefrontService';
import { EditorialButton } from '../../components/storefront/EditorialPrimitives';

export function AccountOverviewPage() {
  const { user, profile, updateProfile } = useAuth();
  const { count: wishlistCount } = useWishlist();
  const toast = useToast();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [saving, setSaving] = useState(false);
  const [orderCount, setOrderCount] = useState(0);

  useEffect(() => {
    setFullName(profile?.full_name || '');
    setPhone(profile?.phone || '');
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    storefrontService
      .listCustomerOrders(user.id)
      .then((orders) => setOrderCount((orders || []).length))
      .catch(() => {});
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ full_name: fullName.trim(), phone: phone.trim() || null });
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link to="/account/orders" className="rounded-2xl bg-ed-surface border border-ed-border p-5 hover:border-ed-border-strong">
          <p className="text-xs uppercase tracking-[0.18em] text-ed-muted">Orders Placed</p>
          <p className="font-serif text-3xl text-ed-primary mt-1 tabular-nums">{orderCount}</p>
          <span className="text-xs text-ed-accent-light mt-2 inline-block">View order history →</span>
        </Link>
        <Link to="/account/wishlist" className="rounded-2xl bg-ed-surface border border-ed-border p-5 hover:border-ed-border-strong">
          <p className="text-xs uppercase tracking-[0.18em] text-ed-muted">Saved Wishlist</p>
          <p className="font-serif text-3xl text-ed-primary mt-1 tabular-nums">{wishlistCount}</p>
          <span className="text-xs text-ed-accent-light mt-2 inline-block">View saved garments →</span>
        </Link>
      </div>

      <form onSubmit={handleSave} className="rounded-[24px] bg-ed-surface border border-ed-border p-6 space-y-4">
        <h2 className="font-serif text-2xl text-ed-primary">Profile Details</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs text-ed-muted mb-1">Full Name</label>
            <input
              id="prof-name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-xs text-ed-muted mb-1">Phone Number</label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="prof-email" className="block text-xs text-ed-muted mb-1">Email</label>
            <input
              id="prof-email"
              disabled
              value={profile?.email || ''}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-ed-canvas-soft border border-ed-border text-sm text-ed-muted"
            />
          </div>
        </div>
        <EditorialButton type="submit" variant="primary" loading={saving}>
          Save Profile
        </EditorialButton>
      </form>
    </div>
  );
}
