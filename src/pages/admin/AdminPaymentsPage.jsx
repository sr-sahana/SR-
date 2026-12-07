import { useCallback, useEffect, useState } from 'react';
import { CreditCard, Download, Eye, IndianRupee, RefreshCw, ShieldAlert } from 'lucide-react';
import { paymentsAdminService } from '../../services/adminExtendedService';
import { downloadCsv } from '../../lib/csvExport';
import { formatDate, formatINR, titleCase } from '../../lib/formatters';
import { useToast } from '../../context/ToastContext';
import { Badge, Card, EmptyState, LoadingState, PageHeader, StatCard, StatusBadge } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

export function AdminPaymentsPage() {
  const toast = useToast();
  const [payments, setPayments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('payments');
  const [statusFilter, setStatusFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await paymentsAdminService.listPaymentsAndSessions();
      setPayments(res.payments || []);
      setSessions(res.sessions || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const verifiedPaidTotal = payments
    .filter((p) => !p.is_simulated && (p.status === 'paid' || p.status === 'cod_collected'))
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const codPendingTotal = payments
    .filter((p) => p.status === 'cod_pending')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const refundedTotal = payments
    .filter((p) => p.status === 'refunded')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const failedSessionsCount = sessions.filter((s) => s.status === 'failed').length;

  const filteredPayments = payments.filter((p) => {
    const matchStatus = statusFilter === 'all' || p.status === statusFilter;
    const matchMethod =
      methodFilter === 'all' ||
      (methodFilter === 'simulated' ? p.is_simulated : p.payment_method === methodFilter);
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (p.order?.order_number || '').toLowerCase().includes(q) ||
      (p.gateway_payment_id || '').toLowerCase().includes(q) ||
      (p.gateway_order_id || '').toLowerCase().includes(q) ||
      (p.order?.customer?.email || '').toLowerCase().includes(q) ||
      (p.order?.customer?.full_name || '').toLowerCase().includes(q);
    return matchStatus && matchMethod && matchSearch;
  });

  const handleExportCsv = () => {
    downloadCsv(
      `sr-clothing-payments-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Order #', 'Customer', 'Method', 'Gateway Method', 'Status', 'Simulated', 'Amount (INR)', 'Gateway Payment ID', 'Gateway Order ID', 'Paid At'],
      filteredPayments.map((p) => [
        p.order?.order_number || '',
        p.order?.customer?.email || '',
        p.payment_method,
        p.gateway_method || '',
        p.status,
        p.is_simulated ? 'Yes' : 'No',
        Number(p.amount || 0).toFixed(2),
        p.gateway_payment_id || '',
        p.gateway_order_id || '',
        p.paid_at || '',
      ])
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments & Razorpay Ledger"
        description="Inspect verified Razorpay transactions, COD collections, refund statuses, and checkout payment sessions."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={load}>
              <RefreshCw className="w-4 h-4" /> Refresh
            </Button>
            <Button variant="gold" size="sm" onClick={handleExportCsv} disabled={!filteredPayments.length}>
              <Download className="w-4 h-4" /> Export CSV
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Verified Collected" value={formatINR(verifiedPaidTotal)} sub="Non-simulated paid & COD collected" icon={IndianRupee} tone="gold" />
        <StatCard label="COD Pending" value={formatINR(codPendingTotal)} sub="Awaiting delivery collection" icon={CreditCard} tone="warning" />
        <StatCard label="Refunded" value={formatINR(refundedTotal)} sub="Marked refunded" icon={RefreshCw} />
        <StatCard label="Failed Sessions" value={failedSessionsCount} sub={`${sessions.length} total Razorpay sessions`} icon={ShieldAlert} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant={tab === 'payments' ? 'gold' : 'secondary'} size="sm" onClick={() => setTab('payments')}>
          Order Payments ({payments.length})
        </Button>
        <Button variant={tab === 'sessions' ? 'gold' : 'secondary'} size="sm" onClick={() => setTab('sessions')}>
          Razorpay Checkout Sessions ({sessions.length})
        </Button>
      </div>

      {tab === 'payments' && (
        <>
          <Card className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="search"
              placeholder="Search order #, pay_..., order_..., or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-xl border border-ed-border bg-ed-surface-raised px-3.5 py-2 text-sm text-ed-primary placeholder:text-ed-muted focus:border-ed-accent-light focus:outline-none"
            />
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              aria-label="Filter by payment method"
              className="rounded-xl border border-ed-border bg-ed-surface-raised px-3.5 py-2 text-sm text-ed-primary"
            >
              <option value="all">All Payment Methods</option>
              <option value="razorpay">Razorpay</option>
              <option value="cod">Cash on Delivery (COD)</option>
              <option value="simulated">Simulated Demo</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by payment status"
              className="rounded-xl border border-ed-border bg-ed-surface-raised px-3.5 py-2 text-sm text-ed-primary"
            >
              <option value="all">All Statuses</option>
              {['paid', 'cod_pending', 'cod_collected', 'pending', 'failed', 'refunded'].map((s) => (
                <option key={s} value={s}>{titleCase(s)}</option>
              ))}
            </select>
          </Card>

          {loading ? (
            <LoadingState />
          ) : filteredPayments.length === 0 ? (
            <EmptyState icon={CreditCard} title="No matching payment records" />
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-ed-canvas-soft border-b border-ed-border text-xs uppercase text-ed-muted">
                    <tr>
                      <th className="py-3 px-4 text-left">Order #</th>
                      <th className="py-3 px-4 text-left">Customer</th>
                      <th className="py-3 px-4 text-left">Method / Gateway</th>
                      <th className="py-3 px-4 text-left">Status</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ed-border/70">
                    {filteredPayments.map((p) => (
                      <tr key={p.id} className="hover:bg-ed-surface-raised/60">
                        <td className="py-3 px-4">
                          <div className="font-mono font-semibold text-ed-primary">{p.order?.order_number || '—'}</div>
                          <div className="text-[11px] text-ed-muted">{formatDate(p.paid_at || p.created_at, true)}</div>
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <div className="text-ed-primary">{p.order?.customer?.full_name || '—'}</div>
                          <div className="text-ed-muted">{p.order?.customer?.email || ''}</div>
                        </td>
                        <td className="py-3 px-4 text-xs space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-ed-primary">{titleCase(p.payment_method)}</span>
                            {p.gateway_method && <Badge tone="info">{titleCase(p.gateway_method)}</Badge>}
                            {p.is_simulated && <Badge tone="warning">Simulated</Badge>}
                          </div>
                          {p.gateway_payment_id && (
                            <div className="font-mono text-[11px] text-ed-muted">{p.gateway_payment_id}</div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={p.status}
                            aria-label={`Update status for ${p.order?.order_number || p.id}`}
                            onChange={async (e) => {
                              try {
                                await paymentsAdminService.updatePaymentStatus(p.id, e.target.value);
                                toast.success('Payment status updated.');
                                load();
                              } catch (err) {
                                toast.error(err.message);
                              }
                            }}
                            className="rounded-lg border border-ed-border bg-ed-surface-raised px-2.5 py-1 text-xs text-ed-primary"
                          >
                            {['pending', 'paid', 'cod_pending', 'cod_collected', 'failed', 'refunded'].map((s) => (
                              <option key={s} value={s}>{titleCase(s)}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right font-semibold tabular-nums text-ed-primary">
                          {formatINR(p.amount)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Button variant="ghost" size="sm" onClick={() => setSelected(p)} title="Inspect Payment">
                            <Eye className="w-4 h-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}

      {tab === 'sessions' && (
        <Card className="overflow-hidden">
          {sessions.length === 0 ? (
            <div className="p-6">
              <EmptyState icon={CreditCard} title="No Razorpay sessions recorded yet" description="Razorpay checkout attempts will appear here with order IDs and failure diagnostics." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-ed-canvas-soft border-b border-ed-border uppercase text-ed-muted">
                  <tr>
                    <th className="py-3 px-4 text-left">Razorpay Order ID</th>
                    <th className="py-3 px-4 text-left">Customer</th>
                    <th className="py-3 px-4 text-left">Linked Order</th>
                    <th className="py-3 px-4 text-left">Status</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4 text-left">Notes / Error</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ed-border/70">
                  {sessions.map((s) => (
                    <tr key={s.id} className="hover:bg-ed-surface-raised/60">
                      <td className="py-3 px-4">
                        <div className="font-mono text-ed-primary">{s.gateway_order_id}</div>
                        <div className="text-[11px] text-ed-muted">{formatDate(s.created_at, true)}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-ed-primary">{s.customer?.full_name || 'Customer'}</div>
                        <div className="text-ed-muted">{s.customer?.email || ''}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-ed-accent-light">{s.order?.order_number || '—'}</td>
                      <td className="py-3 px-4"><StatusBadge status={s.status} /></td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums text-ed-primary">{formatINR(s.amount_inr)}</td>
                      <td className="py-3 px-4 text-ed-muted max-w-xs truncate">{s.error_reason || s.gateway_payment_id || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Payment Details · ${selected?.order?.order_number || ''}`}
        subtitle={selected?.gateway_payment_id || selected?.id}
      >
        {selected && (
          <div className="space-y-4 text-xs text-ed-secondary">
            <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-ed-surface-raised border border-ed-border">
              <div><span className="text-ed-muted block">Method</span><strong className="text-ed-primary">{titleCase(selected.payment_method)}</strong></div>
              <div><span className="text-ed-muted block">Status</span><StatusBadge status={selected.status} /></div>
              <div><span className="text-ed-muted block">Amount</span><strong className="text-ed-accent-light tabular-nums">{formatINR(selected.amount)}</strong></div>
              <div><span className="text-ed-muted block">Paid At</span><span className="text-ed-primary">{formatDate(selected.paid_at, true)}</span></div>
              <div><span className="text-ed-muted block">Gateway Order ID</span><span className="font-mono text-ed-primary">{selected.gateway_order_id || '—'}</span></div>
              <div><span className="text-ed-muted block">Gateway Payment ID</span><span className="font-mono text-ed-primary">{selected.gateway_payment_id || '—'}</span></div>
            </div>
            {selected.gateway_metadata && Object.keys(selected.gateway_metadata).length > 0 && (
              <div className="p-4 rounded-xl bg-ed-canvas-soft border border-ed-border space-y-1">
                <div className="uppercase text-ed-muted font-semibold mb-1">Verified Gateway Metadata</div>
                <pre className="text-[11px] font-mono text-ed-primary overflow-x-auto">
                  {JSON.stringify(selected.gateway_metadata, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
