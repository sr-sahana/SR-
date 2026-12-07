import { useCallback, useEffect, useState } from 'react';
import { Activity, BarChart3, CheckSquare, PackageCheck, ShoppingBag, Truck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { staffOperationsService } from '../../services/staff/staffOperationsService';
import { formatDate, titleCase } from '../../lib/formatters';
import { StaffAccessDenied } from '../../components/staff/StaffProtectedRoute';
import { Card, EmptyState, LoadingState, PageHeader, StatCard } from '../../components/ui/Display';
import { Select } from '../../components/ui/FormControls';

export function StaffActivityPage() {
  const { user, hasPermission } = useAuth();
  const toast = useToast();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const canView = hasPermission(['view_own_activity']);

  const load = useCallback(async () => {
    if (!canView || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setLogs(await staffOperationsService.listMyActivity(user.id));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [canView, user, toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (!canView) {
    return <StaffAccessDenied message="You do not have permission to view activity history." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Operational Activity Log"
        description="Append-only audit trail recorded by trusted PostgreSQL triggers and functions. Cannot be edited or deleted."
      />

      {loading ? (
        <LoadingState />
      ) : logs.length === 0 ? (
        <Card className="p-6">
          <EmptyState icon={Activity} title="No activity recorded yet" description="Order, packing, shipping, stock, support, and task actions appear here automatically." />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-ed-canvas-soft border-b border-ed-border uppercase text-ed-muted">
                <tr>
                  <th className="py-3 px-4 text-left">Timestamp</th>
                  <th className="py-3 px-4 text-left">Action</th>
                  <th className="py-3 px-4 text-left">Entity</th>
                  <th className="py-3 px-4 text-left">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ed-border/70">
                {logs.map((l) => (
                  <tr key={l.id} className="hover:bg-ed-surface-raised/60">
                    <td className="py-2.5 px-4 text-ed-muted whitespace-nowrap">{formatDate(l.created_at, true)}</td>
                    <td className="py-2.5 px-4 font-semibold text-ed-primary">{titleCase(l.action)}</td>
                    <td className="py-2.5 px-4 font-mono text-ed-accent-light">{l.entity_type}</td>
                    <td className="py-2.5 px-4 font-mono text-ed-muted max-w-md truncate">{JSON.stringify(l.details)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

export function StaffReportsPage() {
  const { user, hasPermission } = useAuth();
  const toast = useToast();
  const [days, setDays] = useState('30');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const canView = hasPermission(['view_staff_reports', 'view_assigned_performance']);

  const load = useCallback(async () => {
    if (!canView || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setSummary(await staffOperationsService.getMyPerformanceSummary(user.id, Number(days)));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [canView, user, days, toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (!canView) {
    return <StaffAccessDenied message="You do not have permission to view staff performance reports." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Work Performance Summary"
        description="Calculated exclusively from recorded database activity logs and task timestamps."
        actions={
          <Select value={days} onChange={(e) => setDays(e.target.value)}>
            <option value="7">Last 7 Days</option>
            <option value="30">Last 30 Days</option>
            <option value="90">Last 90 Days</option>
          </Select>
        }
      />

      {loading || !summary ? (
        <LoadingState />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Orders Processed" value={summary.ordersProcessed} sub={`Last ${summary.periodDays} days`} icon={ShoppingBag} tone="gold" />
            <StatCard label="Parcels Packed" value={summary.ordersPacked} sub="Recorded packing updates" icon={PackageCheck} />
            <StatCard label="Shipments Updated" value={summary.shipmentsUpdated} sub="Courier/tracking events" icon={Truck} />
            <StatCard
              label="Tasks Completed"
              value={summary.tasksCompleted}
              sub={`${summary.tasksPending} currently open`}
              icon={CheckSquare}
              tone="success"
            />
          </div>

          <Card className="p-6 space-y-2 text-sm">
            <div className="flex items-center gap-2 text-ed-primary font-serif text-lg">
              <BarChart3 className="w-5 h-5 text-ed-accent-light" />
              Operational Breakdown
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs">
              <div className="p-3 rounded-xl bg-ed-surface-raised border border-ed-border">
                <div className="text-ed-muted">Inventory Operations</div>
                <div className="text-lg font-semibold text-ed-primary mt-1">{summary.inventoryOperations}</div>
              </div>
              <div className="p-3 rounded-xl bg-ed-surface-raised border border-ed-border">
                <div className="text-ed-muted">Support &amp; Return Actions</div>
                <div className="text-lg font-semibold text-ed-primary mt-1">{summary.supportActions}</div>
              </div>
              <div className="p-3 rounded-xl bg-ed-surface-raised border border-ed-border">
                <div className="text-ed-muted">Avg Task Completion Time</div>
                <div className="text-lg font-semibold text-ed-primary mt-1">
                  {summary.avgTaskHours !== null ? `${summary.avgTaskHours} hrs` : 'Insufficient completed tasks'}
                </div>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
