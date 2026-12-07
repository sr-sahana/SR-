import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, Activity } from 'lucide-react';
import { notificationService } from '../../services/marketingAndSettingsService';
import { formatDate, titleCase } from '../../lib/formatters';
import { useToast } from '../../context/ToastContext';
import { Badge, Card, EmptyState, LoadingState, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';

export function AdminActivityPage() {
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [notifs, actLogs] = await Promise.all([
        notificationService.listNotifications(100),
        notificationService.listActivityLogs(150),
      ]);
      setNotifications(notifs || []);
      setLogs(actLogs || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Notifications & Activity Audit Log"
        description="System alerts (low stock, orders, returns) and immutable admin/staff action logs."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              try {
                await notificationService.markAllRead();
                toast.success('All notifications marked as read.');
                load();
              } catch (err) {
                toast.error(err.message);
              }
            }}
          >
            <CheckCheck className="w-4 h-4" /> Mark All Read
          </Button>
        }
      />

      <Card className="p-6">
        <h2 className="font-serif text-xl text-ed-primary mb-4">Admin Notifications ({notifications.length})</h2>
        {notifications.length === 0 ? (
          <EmptyState icon={Bell} title="No notifications" description="Alerts appear automatically on low stock, new orders, and return requests." />
        ) : (
          <div className="divide-y divide-ed-border/70">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`py-3 px-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl ${
                  !n.is_read ? 'bg-ed-surface-raised' : ''
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone={n.type === 'low_stock' ? 'warning' : 'gold'}>{titleCase(n.type)}</Badge>
                    <span className="font-semibold text-sm text-ed-primary">{n.title}</span>
                  </div>
                  <p className="text-xs text-ed-secondary mt-1">{n.message}</p>
                </div>
                <div className="flex items-center gap-3 text-xs shrink-0">
                  <span className="text-ed-muted">{formatDate(n.created_at, true)}</span>
                  {!n.is_read && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        try {
                          await notificationService.markAsRead(n.id);
                          toast.success('Notification marked as read.');
                          load();
                        } catch (err) {
                          toast.error(err.message);
                        }
                      }}
                    >
                      Mark Read
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-6">
        <h2 className="font-serif text-xl text-ed-primary mb-4">Activity Audit Log ({logs.length})</h2>
        {logs.length === 0 ? (
          <EmptyState icon={Activity} title="No activity logged yet" description="Catalog, inventory, order, and settings changes are recorded here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-ed-canvas-soft border-b border-ed-border uppercase text-ed-muted">
                <tr>
                  <th className="py-2.5 px-3 text-left">Timestamp</th>
                  <th className="py-2.5 px-3 text-left">Actor</th>
                  <th className="py-2.5 px-3 text-left">Action</th>
                  <th className="py-2.5 px-3 text-left">Entity</th>
                  <th className="py-2.5 px-3 text-left">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ed-border/70">
                {logs.map((l) => (
                  <tr key={l.id} className="hover:bg-ed-surface-raised/60">
                    <td className="py-2.5 px-3 text-ed-muted whitespace-nowrap">{formatDate(l.created_at, true)}</td>
                    <td className="py-2.5 px-3 text-ed-secondary">{l.actor_email || 'System'}</td>
                    <td className="py-2.5 px-3 font-semibold text-ed-primary">{titleCase(l.action)}</td>
                    <td className="py-2.5 px-3 font-mono text-ed-accent-light">{l.entity_type}</td>
                    <td className="py-2.5 px-3 font-mono text-ed-muted max-w-xs truncate">{JSON.stringify(l.details)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
