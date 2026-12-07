import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckSquare,
  HeadphonesIcon,
  PackageCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { staffOperationsService } from '../../services/staff/staffOperationsService';
import { formatDate, titleCase } from '../../lib/formatters';
import { Badge, Card, EmptyState, LoadingState, PageHeader, StatCard } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';

export function StaffDashboardPage() {
  const { user, profile, staffTemplates, permissions, hasPermission } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await staffOperationsService.getDashboardData({ userId: user.id, hasPermission });
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [user, hasPermission]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading || !data) {
    return <LoadingState label="Loading your authorized staff workspace..." />;
  }

  const canOrders = hasPermission(['view_orders', 'view_assigned_orders']);
  const canPacking = hasPermission(['update_packing']);
  const canShipping = hasPermission(['view_shipments', 'update_shipping', 'assign_courier', 'update_tracking']);
  const canInventory = hasPermission(['view_inventory', 'update_inventory', 'restock_inventory']);
  const canTasks = hasPermission(['view_tasks', 'view_assigned_tasks', 'complete_tasks']);
  const canSupport = hasPermission(['view_support', 'manage_support_tickets', 'respond_to_support']);
  const canNotifs = hasPermission(['view_staff_notifications']);
  const canActivity = hasPermission(['view_own_activity']);

  const pendingOrders = data.orders.filter((o) => ['pending', 'confirmed', 'processing'].includes(o.order_status));
  const awaitingPacking = data.orders.filter((o) => o.packing_status !== 'packed' && !['cancelled', 'returned', 'delivered'].includes(o.order_status));
  const awaitingDispatch = data.orders.filter((o) => o.packing_status === 'packed' && o.shipping_status === 'not_shipped' && !['cancelled', 'returned'].includes(o.order_status));
  const pendingTasks = data.tasks.filter((t) => ['pending', 'in_progress'].includes(t.status));
  const completedTasks = data.tasks.filter((t) => t.status === 'completed');
  const openTickets = data.supportTickets.filter((t) => !['resolved', 'closed'].includes(t.status));

  const templateSummary =
    staffTemplates.length > 0 ? staffTemplates.map((t) => t.name).join(' • ') : 'Custom Permission Profile';

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome, ${profile?.full_name || 'Team Member'}`}
        description={`Role: ${templateSummary} • ${permissions.length} authorized permission(s)`}
        actions={
          <Link to="/staff/profile">
            <Button variant="secondary" size="sm">View Role &amp; Permissions</Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {canOrders && (
          <StatCard
            label="Orders Pending Processing"
            value={pendingOrders.length}
            sub={`${data.orders.length} recent order(s) visible`}
            icon={ShoppingBag}
            tone="gold"
          />
        )}
        {canPacking && (
          <StatCard
            label="Awaiting Packing"
            value={awaitingPacking.length}
            sub="Active fulfillment queue"
            icon={PackageCheck}
          />
        )}
        {canShipping && (
          <StatCard
            label="Ready for Dispatch"
            value={awaitingDispatch.length}
            sub="Packed & awaiting courier"
            icon={Truck}
          />
        )}
        {canTasks && (
          <StatCard
            label="Assigned Tasks"
            value={pendingTasks.length}
            sub={`${completedTasks.length} completed`}
            icon={CheckSquare}
            tone="gold"
          />
        )}
        {canInventory && (
          <StatCard
            label="Low Stock SKUs"
            value={data.lowStockVariants.length}
            sub="At or below threshold"
            icon={AlertTriangle}
            tone={data.lowStockVariants.length > 0 ? 'warning' : 'success'}
          />
        )}
        {canSupport && (
          <StatCard
            label="Open Support & Returns"
            value={openTickets.length + data.returnRequests.filter((r) => ['requested', 'under_review'].includes(r.status)).length}
            sub={`${openTickets.length} tickets • ${data.returnRequests.length} returns`}
            icon={HeadphonesIcon}
          />
        )}
      </div>

      {!canOrders && !canPacking && !canShipping && !canInventory && !canTasks && !canSupport && (
        <Card className="p-6 text-center space-y-2 border-ed-border-strong">
          <p className="font-serif text-lg text-ed-primary">No Operational Modules Assigned Yet</p>
          <p className="text-xs text-ed-secondary">
            Your Staff account is active, but an Administrator has not assigned module permissions yet.
          </p>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {canOrders && (
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg text-ed-primary">Recent Order Queue</h2>
              <Link to="/staff/orders" className="text-xs text-ed-accent-light hover:underline">Open Orders</Link>
            </div>
            {data.orders.length === 0 ? (
              <EmptyState icon={ShoppingBag} title="No orders in queue" description="Authorized customer orders will appear here." />
            ) : (
              <div className="divide-y divide-ed-border/70">
                {data.orders.slice(0, 6).map((o) => (
                  <Link
                    key={o.id}
                    to={`/staff/orders/${o.id}`}
                    className="py-2.5 flex items-center justify-between gap-3 hover:bg-ed-surface-raised/60 px-2 rounded-lg transition-colors"
                  >
                    <div>
                      <div className="text-sm font-medium text-ed-primary">{o.order_number}</div>
                      <div className="text-[11px] text-ed-muted">{formatDate(o.created_at, true)}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone="neutral">{titleCase(o.packing_status)}</Badge>
                      <Badge tone={o.order_status === 'delivered' ? 'success' : 'gold'}>{titleCase(o.order_status)}</Badge>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        )}

        {canTasks && (
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg text-ed-primary">My Assigned Tasks</h2>
              <Link to="/staff/tasks" className="text-xs text-ed-accent-light hover:underline">Manage Tasks</Link>
            </div>
            {data.tasks.length === 0 ? (
              <EmptyState icon={CheckSquare} title="No tasks assigned" description="Tasks assigned by an administrator will appear here." />
            ) : (
              <div className="divide-y divide-ed-border/70">
                {data.tasks.slice(0, 6).map((t) => (
                  <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-ed-primary truncate">{t.title}</div>
                      <div className="text-[11px] text-ed-muted">
                        Priority: {titleCase(t.priority)}{t.due_at ? ` • Due ${formatDate(t.due_at)}` : ''}
                      </div>
                    </div>
                    <Badge tone={t.status === 'completed' ? 'success' : t.priority === 'urgent' ? 'danger' : 'gold'}>
                      {titleCase(t.status)}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {canNotifs && (
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg text-ed-primary">Recent Notifications</h2>
              <Link to="/staff/notifications" className="text-xs text-ed-accent-light hover:underline">All Notifications</Link>
            </div>
            {data.notifications.length === 0 ? (
              <EmptyState icon={Bell} title="No notifications" description="Private staff assignments and alerts appear here." />
            ) : (
              <div className="divide-y divide-ed-border/70">
                {data.notifications.slice(0, 5).map((n) => (
                  <div key={n.id} className="py-2.5 text-xs space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ed-primary">{n.title}</span>
                      {!n.is_read && <Badge tone="gold">New</Badge>}
                    </div>
                    <p className="text-ed-secondary">{n.message}</p>
                    <p className="text-[10px] text-ed-muted">{formatDate(n.created_at, true)}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {canActivity && (
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg text-ed-primary">My Recent Activity</h2>
              <Link to="/staff/activity" className="text-xs text-ed-accent-light hover:underline">View Log</Link>
            </div>
            {data.activities.length === 0 ? (
              <EmptyState icon={Activity} title="No recorded activity yet" description="Operational actions you perform are logged securely." />
            ) : (
              <div className="divide-y divide-ed-border/70">
                {data.activities.slice(0, 6).map((a) => (
                  <div key={a.id} className="py-2.5 flex items-center justify-between text-xs gap-2">
                    <span className="font-medium text-ed-primary">{titleCase(a.action)}</span>
                    <span className="text-ed-muted">{formatDate(a.created_at, true)}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
