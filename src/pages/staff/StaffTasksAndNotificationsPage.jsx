import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, CheckSquare } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { staffOperationsService } from '../../services/staff/staffOperationsService';
import { formatDate, titleCase } from '../../lib/formatters';
import { StaffAccessDenied } from '../../components/staff/StaffProtectedRoute';
import { Badge, Card, EmptyState, LoadingState, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Select, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';

export function StaffTasksPage() {
  const { user, hasPermission } = useAuth();
  const toast = useToast();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [status, setStatus] = useState('in_progress');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const canView = hasPermission(['view_tasks', 'view_assigned_tasks', 'complete_tasks']);
  const canComplete = hasPermission(['complete_tasks', 'view_tasks']);

  const load = useCallback(async () => {
    if (!canView || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setTasks(await staffOperationsService.listMyTasks(user.id));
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
    return <StaffAccessDenied message="You do not have task access permissions." />;
  }

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await staffOperationsService.updateMyTaskStatus({
        taskId: editing.id,
        status,
        completionNotes: notes.trim() || null,
      });
      toast.success('Task progress updated.');
      setEditing(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Assigned Tasks"
        description="Operational tasks assigned to you by Store Administrators."
      />

      {loading ? (
        <LoadingState />
      ) : tasks.length === 0 ? (
        <Card className="p-6">
          <EmptyState icon={CheckSquare} title="No assigned tasks" description="When an Administrator assigns tasks to you, they will appear here." />
        </Card>
      ) : (
        <div className="space-y-3">
          {tasks.map((t) => (
            <Card key={t.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-serif text-lg text-ed-primary">{t.title}</h3>
                  <Badge tone={t.priority === 'urgent' ? 'danger' : t.priority === 'high' ? 'warning' : 'neutral'}>
                    {titleCase(t.priority)}
                  </Badge>
                  <Badge tone={t.status === 'completed' ? 'success' : t.status === 'cancelled' ? 'danger' : 'gold'}>
                    {titleCase(t.status)}
                  </Badge>
                </div>
                {t.instructions && <p className="text-xs text-ed-secondary">{t.instructions}</p>}
                {t.completion_notes && (
                  <p className="text-xs text-ed-accent-light">Completion note: {t.completion_notes}</p>
                )}
                <div className="text-[11px] text-ed-muted flex flex-wrap gap-3">
                  <span>Assigned {formatDate(t.created_at, true)}</span>
                  {t.due_at && <span>Due {formatDate(t.due_at, true)}</span>}
                  {t.order?.id && (
                    <Link to={`/staff/orders/${t.order.id}`} className="text-ed-accent-light hover:underline">
                      Order {t.order.order_number}
                    </Link>
                  )}
                </div>
              </div>
              {canComplete && t.status !== 'cancelled' && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setEditing(t);
                    setStatus(t.status === 'pending' ? 'in_progress' : 'completed');
                    setNotes(t.completion_notes || '');
                  }}
                >
                  Update Progress
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={`Task: ${editing?.title || ''}`}>
        <form onSubmit={handleSave} className="space-y-4">
          <Select label="Task Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </Select>
          <Textarea label="Completion / Progress Notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Save Status</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function StaffNotificationsPage() {
  const { user, hasPermission } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const canView = hasPermission(['view_staff_notifications']);
  const canMark = hasPermission(['mark_staff_notifications_read', 'view_staff_notifications']);

  const load = useCallback(async () => {
    if (!canView || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setItems(await staffOperationsService.listMyNotifications(user.id));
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
    return <StaffAccessDenied message="You do not have permission to access notifications." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Notifications"
        description="Private staff assignments, deadline reminders, and operational notices addressed exclusively to you."
        actions={
          canMark && items.some((i) => !i.is_read) ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                await staffOperationsService.markNotificationRead(null);
                toast.success('All notifications marked read.');
                load();
              }}
            >
              <CheckCheck className="w-4 h-4" /> Mark All Read
            </Button>
          ) : null
        }
      />

      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <Card className="p-6">
          <EmptyState icon={Bell} title="Inbox clear" description="You have no unread or archived staff notifications." />
        </Card>
      ) : (
        <Card className="divide-y divide-ed-border/70">
          {items.map((n) => (
            <div key={n.id} className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${!n.is_read ? 'bg-ed-surface-raised' : ''}`}>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge tone="gold">{titleCase(n.type)}</Badge>
                  <span className="font-medium text-sm text-ed-primary">{n.title}</span>
                </div>
                <p className="text-xs text-ed-secondary">{n.message}</p>
                <p className="text-[11px] text-ed-muted">{formatDate(n.created_at, true)}</p>
              </div>
              {canMark && !n.is_read && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    await staffOperationsService.markNotificationRead(n.id);
                    load();
                  }}
                >
                  Mark Read
                </Button>
              )}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
