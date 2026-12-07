import { useCallback, useEffect, useState } from 'react';
import { HeadphonesIcon, RotateCcw, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { staffOperationsService } from '../../services/staff/staffOperationsService';
import { formatDate, titleCase } from '../../lib/formatters';
import { StaffAccessDenied } from '../../components/staff/StaffProtectedRoute';
import { Badge, Card, EmptyState, LoadingState, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';

export function StaffCustomersPage() {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const canAccess = hasPermission(['view_customers', 'assist_customers', 'view_customer_orders', 'view_customer_contact']);
  const canViewContact = hasPermission(['view_customer_contact', 'assist_customers']);
  const canViewOrders = hasPermission(['view_customer_orders', 'view_orders', 'assist_customers']);

  const load = useCallback(async () => {
    if (!canAccess) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setCustomers(await staffOperationsService.listCustomersForSupport(canViewOrders, canViewContact));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [canAccess, canViewOrders, canViewContact, toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (!canAccess) {
    return <StaffAccessDenied message="You do not have permission to view customer support records." />;
  }

  const q = search.trim().toLowerCase();
  const filtered = customers.filter(
    (c) => !q || c.full_name?.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q) || c.phone?.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Assistance Lookup"
        description="Search permitted customer profiles, contact info, and operational order history without exposing auth or payment data."
      />

      <Card className="p-4">
        <Input placeholder="Search customers by name, email, or phone..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </Card>

      {loading ? (
        <LoadingState />
      ) : filtered.length === 0 ? (
        <Card className="p-6">
          <EmptyState icon={Users} title="No customer profiles matched" description="Registered customer profiles appear here for support lookup." />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((c) => (
            <Card key={c.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-serif text-lg text-ed-primary">{c.full_name || 'Customer'}</h3>
                  <div className="text-xs text-ed-muted">{c.email}</div>
                </div>
                <Badge tone={c.is_active ? 'success' : 'danger'}>{c.is_active ? 'Active' : 'Inactive'}</Badge>
              </div>
              {canViewContact && (
                <div className="text-xs text-ed-secondary space-y-1">
                  <div>Phone: {c.phone || 'Not provided'}</div>
                  {(c.addresses || []).slice(0, 2).map((a) => (
                    <div key={a.id} className="text-ed-muted">
                      Delivery: {[a.line1, a.city, a.state, a.postal_code].filter(Boolean).join(', ')}
                    </div>
                  ))}
                </div>
              )}
              {canViewOrders && (
                <div className="border-t border-ed-border pt-2.5 text-xs space-y-1">
                  <div className="text-ed-muted uppercase tracking-wider text-[10px]">
                    Recent Orders ({c.orders?.length || 0})
                  </div>
                  {(c.orders || []).slice(0, 3).map((o) => (
                    <div key={o.id} className="flex justify-between text-ed-secondary">
                      <span className="font-medium text-ed-primary">{o.order_number}</span>
                      <span>{titleCase(o.order_status)}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function StaffSupportPage() {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState('in_progress');
  const [internalNote, setInternalNote] = useState('');
  const [resolutionSummary, setResolutionSummary] = useState('');
  const [saving, setSaving] = useState(false);

  const canView = hasPermission(['view_support', 'manage_support_tickets', 'respond_to_support']);
  const canUpdate = hasPermission(['manage_support_tickets', 'respond_to_support']);

  const load = useCallback(async () => {
    if (!canView) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setTickets(await staffOperationsService.listSupportTickets());
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [canView, toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (!canView) {
    return <StaffAccessDenied message="You do not have customer support ticket permissions." />;
  }

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await staffOperationsService.updateSupportTicket({
        ticketId: selected.id,
        status,
        internalNote: internalNote.trim() || null,
        resolutionSummary: resolutionSummary.trim() || null,
      });
      toast.success('Support ticket updated.');
      setSelected(null);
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
        title="Customer Support Tickets"
        description="Manage customer questions, delivery clarifications, and assigned support cases."
      />

      {loading ? (
        <LoadingState />
      ) : tickets.length === 0 ? (
        <Card className="p-6">
          <EmptyState icon={HeadphonesIcon} title="No support tickets" description="Customer support requests will appear here once submitted or assigned." />
        </Card>
      ) : (
        <div className="space-y-3">
          {tickets.map((t) => (
            <Card key={t.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-ed-accent-light">{t.ticket_number}</span>
                  <h3 className="font-medium text-ed-primary">{t.subject}</h3>
                  <Badge tone={t.status === 'resolved' ? 'success' : t.priority === 'urgent' ? 'danger' : 'gold'}>
                    {titleCase(t.status)}
                  </Badge>
                </div>
                <p className="text-xs text-ed-secondary">{t.description}</p>
                <div className="text-[11px] text-ed-muted">
                  Customer: {t.customer?.full_name || t.customer?.email} {t.order?.order_number ? `• Order ${t.order.order_number}` : ''} • {formatDate(t.created_at, true)}
                </div>
              </div>
              {canUpdate && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSelected(t);
                    setStatus(t.status);
                    setInternalNote('');
                    setResolutionSummary(t.resolution_summary || '');
                  }}
                >
                  Handle Ticket
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={`Ticket: ${selected?.ticket_number || ''}`}>
        <form onSubmit={handleSave} className="space-y-4">
          <Select label="Ticket Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="awaiting_customer">Awaiting Customer</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </Select>
          <Textarea label="Append Internal Support Note" rows={3} value={internalNote} onChange={(e) => setInternalNote(e.target.value)} />
          <Textarea label="Resolution Summary" rows={2} value={resolutionSummary} onChange={(e) => setResolutionSummary(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setSelected(null)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Update Ticket</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function StaffReturnsPage() {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState('under_review');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const canView = hasPermission(['view_support', 'manage_returns']);
  const canManage = hasPermission(['manage_returns']);

  const load = useCallback(async () => {
    if (!canView) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setReturns(await staffOperationsService.listReturnRequests());
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [canView, toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (!canView) {
    return <StaffAccessDenied message="You do not have permission to review return or exchange requests." />;
  }

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await staffOperationsService.updateReturnRequest({ returnId: selected.id, status, note });
      toast.success('Return request updated.');
      setSelected(null);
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
        title="Return &amp; Exchange Requests"
        description="Inspect and process customer return/exchange submissions according to store policy."
      />

      {loading ? (
        <LoadingState />
      ) : returns.length === 0 ? (
        <Card className="p-6">
          <EmptyState icon={RotateCcw} title="No return requests" description="Submitted customer returns and exchanges will appear here." />
        </Card>
      ) : (
        <div className="space-y-3">
          {returns.map((r) => (
            <Card key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge tone="neutral">{titleCase(r.request_type)}</Badge>
                  <span className="font-semibold text-ed-primary">{r.order?.order_number || 'Order'}</span>
                  <Badge tone={r.status === 'approved' || r.status === 'completed' ? 'success' : r.status === 'rejected' ? 'danger' : 'gold'}>
                    {titleCase(r.status)}
                  </Badge>
                </div>
                <p className="text-xs text-ed-secondary">Reason: {r.reason}</p>
                {r.condition_notes && <p className="text-xs text-ed-muted">Condition: {r.condition_notes}</p>}
                <p className="text-[11px] text-ed-muted">
                  Customer: {r.customer?.full_name || r.customer?.email} • {formatDate(r.created_at, true)}
                </p>
              </div>
              {canManage && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSelected(r);
                    setStatus(r.status);
                    setNote('');
                  }}
                >
                  Review Request
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={`Return Review: ${selected?.order?.order_number || ''}`}>
        <form onSubmit={handleSave} className="space-y-4">
          <Select label="Decision / Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="requested">Requested</option>
            <option value="under_review">Under Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="completed">Completed</option>
          </Select>
          <Textarea label="Staff Inspection Note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setSelected(null)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Save Decision</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
