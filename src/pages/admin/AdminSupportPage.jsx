import { useCallback, useEffect, useState } from 'react';
import { HeadphonesIcon, RotateCcw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { supportAdminService } from '../../services/adminExtendedService';
import { formatDate, formatINR, titleCase } from '../../lib/formatters';
import { Badge, Card, EmptyState, LoadingState, PageHeader, StatCard, StatusBadge } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Select, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';

export function AdminSupportPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [returns, setReturns] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [ticketsAvailable, setTicketsAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('returns');
  const [search, setSearch] = useState('');

  const [activeReturn, setActiveReturn] = useState(null);
  const [returnForm, setReturnForm] = useState({ status: 'under_review', admin_notes: '' });

  const [activeTicket, setActiveTicket] = useState(null);
  const [ticketForm, setTicketForm] = useState({
    status: 'open',
    priority: 'normal',
    internal_notes: '',
    resolution_summary: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await supportAdminService.listReturnsAndTickets();
      setReturns(res.returns || []);
      setTickets(res.tickets || []);
      setTicketsAvailable(Boolean(res.ticketsAvailable));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const q = search.trim().toLowerCase();
  const filteredReturns = returns.filter(
    (r) =>
      !q ||
      (r.order?.order_number || '').toLowerCase().includes(q) ||
      (r.customer?.email || '').toLowerCase().includes(q) ||
      (r.customer?.full_name || '').toLowerCase().includes(q) ||
      (r.reason || '').toLowerCase().includes(q)
  );

  const filteredTickets = tickets.filter(
    (t) =>
      !q ||
      (t.ticket_number || '').toLowerCase().includes(q) ||
      (t.subject || '').toLowerCase().includes(q) ||
      (t.customer?.email || '').toLowerCase().includes(q) ||
      (t.customer?.full_name || '').toLowerCase().includes(q)
  );

  const pendingReturnsCount = returns.filter((r) => ['requested', 'under_review'].includes(r.status)).length;
  const openTicketsCount = tickets.filter((t) => ['open', 'in_progress', 'awaiting_customer'].includes(t.status)).length;

  const handleSaveReturn = async (e) => {
    e.preventDefault();
    if (!activeReturn) return;
    setSaving(true);
    try {
      await supportAdminService.updateReturnRequest(activeReturn.id, {
        status: returnForm.status,
        admin_notes: returnForm.admin_notes.trim() || null,
        reviewed_by: user?.id || null,
      });
      toast.success('Return/exchange request updated.');
      setActiveReturn(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTicket = async (e) => {
    e.preventDefault();
    if (!activeTicket) return;
    setSaving(true);
    try {
      await supportAdminService.updateSupportTicket(activeTicket.id, {
        status: ticketForm.status,
        priority: ticketForm.priority,
        internal_notes: ticketForm.internal_notes,
        resolution_summary: ticketForm.resolution_summary,
      });
      toast.success('Support ticket updated.');
      setActiveTicket(null);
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
        title="Returns, Exchanges & Support Desk"
        description="Review customer return/exchange requests and resolve support tickets across orders."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Returns" value={returns.length} sub={`${pendingReturnsCount} awaiting review`} icon={RotateCcw} tone="warning" />
        <StatCard label="Completed Returns" value={returns.filter((r) => r.status === 'completed').length} icon={RotateCcw} tone="success" />
        <StatCard label="Open Tickets" value={openTicketsCount} sub={`${tickets.length} total support tickets`} icon={HeadphonesIcon} tone="gold" />
        <StatCard label="Resolved Tickets" value={tickets.filter((t) => ['resolved', 'closed'].includes(t.status)).length} icon={HeadphonesIcon} tone="success" />
      </div>

      <Card className="p-4 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex flex-wrap gap-2">
          <Button variant={tab === 'returns' ? 'gold' : 'secondary'} size="sm" onClick={() => setTab('returns')}>
            Returns & Exchanges ({returns.length})
          </Button>
          <Button variant={tab === 'tickets' ? 'gold' : 'secondary'} size="sm" onClick={() => setTab('tickets')}>
            Support Tickets ({tickets.length})
          </Button>
        </div>
        <input
          type="search"
          placeholder="Search order #, ticket #, customer, or reason..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-xl border border-ed-border bg-ed-surface-raised px-3.5 py-2 text-sm text-ed-primary placeholder:text-ed-muted focus:border-ed-accent-light focus:outline-none sm:w-80"
        />
      </Card>

      {loading ? (
        <LoadingState />
      ) : tab === 'returns' ? (
        filteredReturns.length === 0 ? (
          <EmptyState icon={RotateCcw} title="No return or exchange requests" description="Requests submitted by customers on delivered orders appear here." />
        ) : (
          <div className="space-y-3">
            {filteredReturns.map((r) => (
              <Card key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="gold">{titleCase(r.request_type)}</Badge>
                    <StatusBadge status={r.status} />
                    <span className="font-mono text-xs text-ed-primary">{r.order?.order_number || 'Order'}</span>
                    {r.order?.total_amount != null && (
                      <span className="text-xs text-ed-muted tabular-nums">({formatINR(r.order.total_amount)})</span>
                    )}
                  </div>
                  <p className="text-sm text-ed-primary">{r.reason}</p>
                  <p className="text-xs text-ed-muted">
                    Customer: {r.customer?.full_name || r.customer?.email || 'Shopper'} · Submitted {formatDate(r.created_at, true)}
                  </p>
                  {r.admin_notes && <p className="text-xs text-ed-secondary">Admin Note: {r.admin_notes}</p>}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setActiveReturn(r);
                    setReturnForm({ status: r.status, admin_notes: r.admin_notes || '' });
                  }}
                >
                  Review Request
                </Button>
              </Card>
            ))}
          </div>
        )
      ) : !ticketsAvailable ? (
        <EmptyState icon={HeadphonesIcon} title="Support tickets table unavailable" description="Run migration 0003 in Supabase SQL Editor to enable support_tickets." />
      ) : filteredTickets.length === 0 ? (
        <EmptyState icon={HeadphonesIcon} title="No support tickets found" description="Customer support enquiries will appear here." />
      ) : (
        <div className="space-y-3">
          {filteredTickets.map((t) => (
            <Card key={t.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-ed-accent-light">{t.ticket_number}</span>
                  <StatusBadge status={t.status} />
                  <Badge tone={t.priority === 'urgent' || t.priority === 'high' ? 'danger' : 'neutral'}>
                    {titleCase(t.priority)} Priority
                  </Badge>
                  {t.order?.order_number && (
                    <span className="font-mono text-xs text-ed-muted">Order: {t.order.order_number}</span>
                  )}
                </div>
                <p className="text-sm font-medium text-ed-primary">{t.subject}</p>
                {t.description && <p className="text-xs text-ed-secondary">{t.description}</p>}
                <p className="text-xs text-ed-muted">
                  {t.customer?.full_name || t.customer?.email || 'Customer'} · {formatDate(t.created_at, true)}
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setActiveTicket(t);
                  setTicketForm({
                    status: t.status,
                    priority: t.priority,
                    internal_notes: t.internal_notes || '',
                    resolution_summary: t.resolution_summary || '',
                  });
                }}
              >
                Manage Ticket
              </Button>
            </Card>
          ))}
        </div>
      )}

      {/* Return Modal */}
      <Modal
        open={Boolean(activeReturn)}
        onClose={() => setActiveReturn(null)}
        title={`Review ${titleCase(activeReturn?.request_type || '')} Request`}
        subtitle={activeReturn?.order?.order_number}
      >
        <form onSubmit={handleSaveReturn} className="space-y-4">
          <div className="p-3 rounded-xl bg-ed-surface-raised border border-ed-border text-xs text-ed-secondary space-y-1">
            <div className="text-ed-primary font-medium">Reason: {activeReturn?.reason}</div>
            {activeReturn?.condition_notes && <div>Condition: {activeReturn.condition_notes}</div>}
          </div>
          <Select
            label="Decision / Status"
            value={returnForm.status}
            onChange={(e) => setReturnForm((p) => ({ ...p, status: e.target.value }))}
          >
            {['requested', 'under_review', 'approved', 'rejected', 'completed'].map((s) => (
              <option key={s} value={s}>{titleCase(s)}</option>
            ))}
          </Select>
          <Textarea
            label="Admin Review Notes"
            rows={3}
            value={returnForm.admin_notes}
            onChange={(e) => setReturnForm((p) => ({ ...p, admin_notes: e.target.value }))}
            placeholder="Pickup schedule, quality inspection notes, or refund remarks..."
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setActiveReturn(null)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Save Decision</Button>
          </div>
        </form>
      </Modal>

      {/* Support Ticket Modal */}
      <Modal
        open={Boolean(activeTicket)}
        onClose={() => setActiveTicket(null)}
        title={`Ticket ${activeTicket?.ticket_number || ''}`}
        subtitle={activeTicket?.subject}
      >
        <form onSubmit={handleSaveTicket} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Ticket Status"
              value={ticketForm.status}
              onChange={(e) => setTicketForm((p) => ({ ...p, status: e.target.value }))}
            >
              {['open', 'in_progress', 'awaiting_customer', 'resolved', 'closed'].map((s) => (
                <option key={s} value={s}>{titleCase(s)}</option>
              ))}
            </Select>
            <Select
              label="Priority"
              value={ticketForm.priority}
              onChange={(e) => setTicketForm((p) => ({ ...p, priority: e.target.value }))}
            >
              {['low', 'normal', 'high', 'urgent'].map((p) => (
                <option key={p} value={p}>{titleCase(p)}</option>
              ))}
            </Select>
          </div>
          <Textarea
            label="Internal Notes"
            rows={2}
            value={ticketForm.internal_notes}
            onChange={(e) => setTicketForm((p) => ({ ...p, internal_notes: e.target.value }))}
          />
          <Textarea
            label="Resolution Summary"
            rows={3}
            value={ticketForm.resolution_summary}
            onChange={(e) => setTicketForm((p) => ({ ...p, resolution_summary: e.target.value }))}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setActiveTicket(null)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Update Ticket</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
