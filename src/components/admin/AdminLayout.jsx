import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  Boxes,
  ChevronDown,
  CreditCard,
  ExternalLink,
  FolderTree,
  HeadphonesIcon,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Package,
  Palette,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
  User,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { dashboardService, notificationService } from '../../services/marketingAndSettingsService';
import { formatDate } from '../../lib/formatters';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/reports', label: 'Sales & Reports', icon: BarChart3 },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { to: '/admin/products', label: 'Products', icon: Package },
      { to: '/admin/brands', label: 'Brands', icon: Sparkles },
      { to: '/admin/categories', label: 'Categories', icon: FolderTree },
      { to: '/admin/attributes', label: 'Attributes', icon: Palette },
      { to: '/admin/suppliers', label: 'Suppliers', icon: Warehouse },
    ],
  },
  {
    label: 'Inventory',
    items: [
      { to: '/admin/inventory', label: 'Stock & Ledger', icon: Boxes, countKey: 'stockAlerts' },
    ],
  },
  {
    label: 'Sales',
    items: [
      { to: '/admin/orders', label: 'Orders', icon: ShoppingBag, countKey: 'pendingOrders' },
      { to: '/admin/customers', label: 'Customers', icon: Users },
      { to: '/admin/reviews', label: 'Reviews', icon: MessageSquareQuote, countKey: 'pendingReviews' },
      { to: '/admin/coupons', label: 'Promotions', icon: Tag },
      { to: '/admin/payments', label: 'Payments', icon: CreditCard },
    ],
  },
  {
    label: 'Content',
    items: [
      { to: '/admin/content', label: 'Banners & Content', icon: ImageIcon },
      { to: '/admin/shipping', label: 'Shipping Rules', icon: Truck },
      { to: '/admin/support', label: 'Returns & Support', icon: HeadphonesIcon },
    ],
  },
  {
    label: 'Team & Config',
    items: [
      { to: '/admin/staff', label: 'Staff', icon: ShieldCheck },
      { to: '/admin/settings', label: 'GST & Settings', icon: Settings },
      { to: '/admin/activity', label: 'Activity Logs', icon: Activity },
      { to: '/admin/profile', label: 'My Profile', icon: User },
    ],
  },
];

const ROUTE_META = Object.fromEntries(
  NAV_GROUPS.flatMap((g) =>
    g.items.map((i) => [i.to, { group: g.label, title: i.label }])
  )
);

function getInitials(name, fallback = 'SR') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function AdminLayout() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [sidebarCounts, setSidebarCounts] = useState({
    stockAlerts: 0,
    pendingOrders: 0,
    pendingReviews: 0,
  });

  const loadHeaderData = async () => {
    try {
      const [list, counts] = await Promise.all([
        notificationService.listNotifications(12),
        dashboardService.getSidebarCounts(),
      ]);
      setNotifications(list || []);
      if (counts) setSidebarCounts(counts);
    } catch {
      // Non-blocking in layout chrome
    }
  };

  useEffect(() => {
    loadHeaderData();
  }, [location.pathname]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const routeMeta = ROUTE_META[location.pathname] || { group: 'Admin', title: 'Administration' };
  const storefrontUrl = import.meta.env.VITE_MAIN_PORTAL_URL?.trim() || 'http://localhost:5173';
  const adminInitials = getInitials(profile?.full_name, 'SR');

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch {
      // ignore
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  const handleGlobalSearchSubmit = (e) => {
    e.preventDefault();
    const term = globalSearch.trim();
    if (!term) return;
    if (/^(ord[-_]?|#)/i.test(term)) {
      navigate(`/admin/orders?q=${encodeURIComponent(term.replace(/^#/, ''))}`);
    } else {
      navigate(`/admin/products?q=${encodeURIComponent(term)}`);
    }
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-ed-surface border-r border-ed-border text-ed-primary w-64">
      <div className="px-5 pt-5 pb-4 border-b border-ed-border">
        <div className="flex items-center justify-between gap-2">
          <Link to="/admin" onClick={() => setSidebarOpen(false)} className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#18181B] p-1 border border-ed-border shrink-0 flex items-center justify-center">
              <img src="/sr-logo.png" alt="SR Clothing" className="w-full h-full object-contain" />
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-sans font-bold text-base tracking-tight text-ed-primary truncate">
                SR Clothing
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-[#FBF3E0] text-[#8E6728] border border-[#EBD8AC] shrink-0">
                ADMIN
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-ed-muted hover:text-ed-primary"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-[11px] text-ed-muted mt-1.5">Crafted Apparel. Seamless Ops.</p>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ed-muted">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const badgeCount = item.countKey ? sidebarCounts[item.countKey] || 0 : 0;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[13px] transition-colors ${
                        isActive
                          ? 'bg-[#18181B] text-white font-semibold shadow-sm'
                          : 'text-ed-secondary hover:bg-ed-surface-raised hover:text-ed-primary'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {badgeCount > 0 && (
                          <span
                            className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold tabular-nums ${
                              isActive
                                ? 'bg-white/20 text-white'
                                : 'bg-[#F5EFE2] text-[#7D5C25]'
                            }`}
                          >
                            {badgeCount}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-ed-border p-3.5 bg-ed-surface">
        <Link
          to="/admin/products?new=1"
          onClick={() => setSidebarOpen(false)}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#18181B] hover:bg-[#27272A] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-ed-canvas text-ed-primary">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">{SidebarContent}</aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-50 flex">{SidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-ed-border bg-ed-surface/95 backdrop-blur-md px-4 sm:px-6 h-16">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-xl p-2 text-ed-primary hover:bg-ed-surface-raised"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-[11px] text-ed-muted leading-none truncate">
                {routeMeta.group} / {routeMeta.title}
              </div>
              <div className="text-base font-semibold text-ed-primary leading-tight mt-0.5 truncate">
                {routeMeta.title}
              </div>
            </div>
          </div>

          <form onSubmit={handleGlobalSearchSubmit} className="hidden md:flex items-center flex-1 max-w-xs lg:max-w-sm">
            <div className="relative w-full">
              <Search className="w-3.5 h-3.5 text-ed-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search products, orders..."
                aria-label="Search products or orders"
                className="w-full rounded-full border border-ed-border bg-ed-surface-raised pl-9 pr-4 py-1.5 text-xs text-ed-primary placeholder:text-ed-muted focus:border-ed-primary focus:bg-ed-surface focus:outline-none transition"
              />
            </div>
          </form>

          <div className="flex items-center gap-2.5 relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setProfileMenuOpen(false);
                if (!notifOpen) loadHeaderData();
              }}
              className="relative rounded-full w-9 h-9 border border-ed-border bg-ed-surface hover:bg-ed-surface-raised flex items-center justify-center transition"
              aria-label="Admin notifications"
            >
              <Bell className="w-4 h-4 text-ed-primary" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#18181B] px-1 text-[10px] font-bold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 rounded-2xl border border-ed-border bg-ed-surface shadow-ed z-50 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-ed-border bg-ed-canvas-soft">
                  <span className="text-xs font-semibold uppercase tracking-wider text-ed-primary">Notifications</span>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      navigate('/admin/activity');
                    }}
                    className="text-xs font-medium text-ed-accent-light hover:underline"
                  >
                    View all
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-ed-border">
                  {notifications.length === 0 ? (
                    <p className="p-4 text-xs text-ed-muted text-center">No notifications yet.</p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-3 text-xs ${n.is_read ? 'bg-ed-surface' : 'bg-ed-surface-raised'}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-ed-primary">{n.title}</span>
                          {!n.is_read && (
                            <button
                              type="button"
                              onClick={() => handleMarkRead(n.id)}
                              className="text-[11px] font-medium text-ed-accent-light hover:underline shrink-0"
                            >
                              Mark read
                            </button>
                          )}
                        </div>
                        <p className="text-ed-secondary mt-0.5">{n.message}</p>
                        <p className="text-[10px] text-ed-muted mt-1">{formatDate(n.created_at, true)}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            <a
              href={storefrontUrl}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-ed-border bg-ed-surface hover:bg-ed-surface-raised px-3.5 py-1.5 text-xs font-medium text-ed-primary transition"
            >
              Storefront
              <ExternalLink className="w-3 h-3 text-ed-muted" />
            </a>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                aria-label="Open administrator profile menu"
                aria-expanded={profileMenuOpen}
                className="flex items-center gap-2 px-2 py-1 rounded-full hover:bg-ed-surface-raised transition text-left"
              >
                <div className="w-8 h-8 rounded-full bg-ed-canvas-soft border border-ed-border flex items-center justify-center text-xs font-semibold text-ed-primary">
                  {adminInitials}
                </div>
                <div className="hidden xl:block text-left">
                  <div className="text-xs font-semibold text-ed-primary leading-tight">
                    {profile?.full_name || 'SR Clothing Admin'}
                  </div>
                  <div className="text-[10px] text-ed-muted leading-tight">Administrator</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-ed-muted hidden sm:block" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-ed-surface border border-ed-border shadow-ed overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-ed-border bg-ed-canvas-soft">
                    <div className="text-xs font-semibold text-ed-primary truncate">
                      {profile?.full_name || 'Administrator'}
                    </div>
                    <div className="text-[11px] text-ed-muted truncate">{profile?.email || 'Administrator Account'}</div>
                  </div>
                  <div className="p-1.5 space-y-0.5">
                    <Link
                      to="/admin/profile"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-ed-secondary hover:bg-ed-surface-raised hover:text-ed-primary transition"
                    >
                      <User className="w-3.5 h-3.5" />
                      My Profile & Password
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        handleSignOut();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-ed-error hover:bg-ed-error/10 transition text-left"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-ed-border bg-ed-surface hover:bg-ed-surface-raised px-3.5 py-1.5 text-xs font-medium text-ed-primary transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
