import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  Boxes,
  CheckSquare,
  ChevronRight,
  HeadphonesIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PackageCheck,
  RotateCcw,
  ShoppingBag,
  Truck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabaseClient';
import { formatDate } from '../../lib/formatters';

const STAFF_NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { to: '/staff/dashboard', label: 'Dashboard', icon: LayoutDashboard, perm: null },
      { to: '/staff/tasks', label: 'Assigned Tasks', icon: CheckSquare, perm: ['view_tasks', 'view_assigned_tasks', 'complete_tasks'] },
      { to: '/staff/notifications', label: 'Notifications', icon: Bell, perm: ['view_staff_notifications'] },
    ],
  },
  {
    label: 'Order Operations',
    items: [
      { to: '/staff/orders', label: 'Orders', icon: ShoppingBag, perm: ['view_orders', 'view_assigned_orders'] },
      { to: '/staff/packing', label: 'Packing Queue', icon: PackageCheck, perm: ['update_packing'] },
      { to: '/staff/shipments', label: 'Shipments', icon: Truck, perm: ['view_shipments', 'update_shipping', 'assign_courier', 'update_tracking'] },
    ],
  },
  {
    label: 'Catalog & Stock',
    items: [
      { to: '/staff/products', label: 'Products', icon: Package, perm: ['view_products'] },
      { to: '/staff/inventory', label: 'Inventory', icon: Boxes, perm: ['view_inventory', 'update_inventory', 'restock_inventory', 'view_inventory_movements'] },
    ],
  },
  {
    label: 'Customer Care',
    items: [
      { to: '/staff/customers', label: 'Customers', icon: Users, perm: ['view_customers', 'assist_customers', 'view_customer_orders'] },
      { to: '/staff/support', label: 'Support Tickets', icon: HeadphonesIcon, perm: ['view_support', 'manage_support_tickets', 'respond_to_support'] },
      { to: '/staff/returns', label: 'Return Requests', icon: RotateCcw, perm: ['view_support', 'manage_returns'] },
    ],
  },
  {
    label: 'Insights & Account',
    items: [
      { to: '/staff/activity', label: 'My Activity', icon: Activity, perm: ['view_own_activity'] },
      { to: '/staff/reports', label: 'Performance', icon: BarChart3, perm: ['view_staff_reports', 'view_assigned_performance'] },
      { to: '/staff/profile', label: 'My Profile', icon: UserCircle, perm: null },
    ],
  },
];

const ROUTE_TITLES = Object.fromEntries(
  STAFF_NAV_GROUPS.flatMap((g) => g.items.map((i) => [i.to, i.label]))
);

export function StaffLayout() {
  const { user, profile, staffTemplates, hasPermission, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);

  const visibleGroups = useMemo(
    () =>
      STAFF_NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => !item.perm || hasPermission(item.perm)),
      })).filter((g) => g.items.length > 0),
    [hasPermission]
  );

  const loadNotifications = useCallback(async () => {
    if (!supabase || !user || !hasPermission('view_staff_notifications')) {
      setNotifications([]);
      return;
    }
    try {
      const { data } = await supabase
        .from('staff_notifications')
        .select('*')
        .eq('recipient_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);
      setNotifications(data || []);
    } catch {
      // Table may not exist prior to migration 0003
    }
  }, [user, hasPermission]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const currentTitle =
    ROUTE_TITLES[location.pathname] ||
    (location.pathname.startsWith('/staff/orders/') ? 'Order Details' : 'Staff Workspace');

  const handleMarkRead = async (id) => {
    try {
      await supabase.rpc('staff_mark_notification_read', { p_notification_id: id });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch {
      // ignore
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/staff/login', { replace: true });
  };

  const roleBadgeText =
    staffTemplates?.length > 0 ? staffTemplates.map((t) => t.name).join(' • ') : 'Staff Member';

  const SidebarContent = (
    <div className="flex flex-col h-full bg-ed-surface border-r border-ed-border text-ed-primary w-64">
      <div className="flex items-center justify-between px-5 py-4 border-b border-ed-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#F4F0E9] p-1 border border-ed-border-strong shrink-0">
            <img src="/sr-logo.png" alt="SR Clothing" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0">
            <div className="font-serif text-base tracking-wide text-ed-primary">SR CLOTHING</div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-ed-accent-light">Staff Portal</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden text-ed-muted hover:text-ed-primary"
          aria-label="Close staff navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Staff navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {visibleGroups.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-ed-muted">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                        isActive
                          ? 'ed-gold-gradient text-ed-canvas font-semibold shadow-sm'
                          : 'text-ed-secondary hover:bg-ed-surface-raised hover:text-ed-primary'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-ed-border space-y-2">
        <div className="px-3 py-2 rounded-xl bg-ed-surface-raised border border-ed-border">
          <div className="text-xs font-medium text-ed-primary truncate">
            {profile?.full_name || profile?.email}
          </div>
          <div className="text-[11px] text-ed-accent-light truncate">{roleBadgeText}</div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-ed-error hover:bg-ed-error/10 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-ed-canvas text-ed-primary flex">
      <aside className="hidden lg:block shrink-0">{SidebarContent}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-50 h-full">{SidebarContent}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-ed-surface/95 backdrop-blur-md border-b border-ed-border px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-ed-secondary hover:bg-ed-surface-raised"
              aria-label="Open staff menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-ed-muted">
              <span className="hidden sm:inline">SR Clothing Staff</span>
              <ChevronRight className="w-3.5 h-3.5 hidden sm:inline" />
              <span className="font-medium text-ed-primary text-sm">{currentTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {hasPermission('view_staff_notifications') && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative p-2 rounded-xl border border-ed-border text-ed-secondary hover:bg-ed-surface-raised"
                  aria-label="Staff notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-ed-accent text-ed-canvas text-[10px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-ed-surface border border-ed-border-strong rounded-2xl shadow-ed overflow-hidden z-30">
                    <div className="px-4 py-3 border-b border-ed-border flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-ed-secondary">
                        Staff Notifications
                      </span>
                      <Link
                        to="/staff/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-ed-accent-light hover:underline"
                      >
                        View all
                      </Link>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-ed-border/70">
                      {notifications.length === 0 ? (
                        <p className="p-4 text-xs text-ed-muted text-center">No staff notifications yet.</p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`p-3 text-xs ${n.is_read ? 'bg-ed-surface' : 'bg-ed-surface-raised'}`}
                          >
                            <div className="flex justify-between gap-2">
                              <span className="font-semibold text-ed-primary">{n.title}</span>
                              {!n.is_read && (
                                <button
                                  type="button"
                                  onClick={() => handleMarkRead(n.id)}
                                  className="text-[11px] text-ed-accent-light hover:underline shrink-0"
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
              </div>
            )}

            <Link
              to="/staff/profile"
              className="hidden sm:flex items-center gap-2 rounded-xl border border-ed-border px-3 py-1.5 text-xs text-ed-secondary hover:bg-ed-surface-raised hover:text-ed-primary"
            >
              <UserCircle className="w-4 h-4 text-ed-accent-light" />
              <span className="truncate max-w-[140px]">{profile?.full_name || 'Staff Profile'}</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
