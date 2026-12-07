import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Clock, Heart, LogOut, MapPin, Package, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const ACCOUNT_NAV = [
  { to: '/account', label: 'Profile & Overview', icon: User, end: true },
  { to: '/account/orders', label: 'Orders & Tracking', icon: Package },
  { to: '/account/addresses', label: 'Saved Addresses', icon: MapPin },
  { to: '/account/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/account/recently-viewed', label: 'Recently Viewed', icon: Clock },
];

export function AccountLayout() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 lg:py-12">
      <div className="border-b border-ed-border pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-ed-accent-light">Client Account</p>
          <h1 className="font-serif text-3xl sm:text-4xl text-ed-primary mt-1">
            {profile?.full_name ? `Welcome, ${profile.full_name}` : 'My Account'}
          </h1>
          <p className="text-xs text-ed-muted mt-1">{profile?.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-ed-surface border border-ed-border text-xs text-ed-secondary hover:text-ed-primary hover:border-ed-border-strong w-fit"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-3 rounded-[24px] bg-ed-surface border border-ed-border p-4 space-y-1.5">
          {ACCOUNT_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-colors ${
                    isActive
                      ? 'bg-ed-surface-raised text-ed-accent-light border border-ed-border-strong font-medium'
                      : 'text-ed-secondary hover:bg-ed-surface-raised/60 hover:text-ed-primary'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </aside>

        <div className="lg:col-span-9">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
