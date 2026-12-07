import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Printer, ShoppingBag, XCircle } from 'lucide-react';
import { orderService } from '../../services/orderService';
import { settingsService } from '../../services/marketingAndSettingsService';
import { formatDate, formatINR } from '../../lib/formatters';
import { openPrintableInvoice } from '../../lib/invoiceRenderer';
import { useToast } from '../../context/ToastContext';
import { Badge, Card, EmptyState, LoadingState, PageHeader, StatusBadge } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';

export function AdminOrdersPage() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [businessSettings, setBusinessSettings] = useState({});
  const [taxSettings, setTaxSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(() => searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);
  const [cancellingOrder, setCancellingOrder] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [restockOnCancel, setRestockOnCancel] = useState(true);
  const [modalNotice, setModalNotice] = useState(null);
  const [editStatus, setEditStatus] = useState({
    order_status: '',
    packing_status: '',
    shipping_status: '',
    courier_name: '',
    tracking_number: '',
    admin_notes: '',
  });

  const load = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const [ords, biz, tax] = await Promise.all([
        orderService.listOrders(),
        settingsService.getBusinessSettings(),
        settingsService.getTaxSettings(),
      ]);
      setOrders(ords || []);
      setBusinessSettings(biz || {});
      setTaxSettings(tax || {});
      setSelectedOrder((prev) => (prev ? (ords || []).find((o) => o.id === prev.id) || null : null));
    } catch (err) {
      toast.error(err.message);
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load(true);
  }, [load]);

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) {
      setSearch(qParam);
    }
  }, [searchParams]);

  const openOrder = (o) => {
    setSelectedOrder(o);
    setModalNotice(null);
    setConfirmCancelOpen(false);
    setRestockOnCancel(true);
    setEditStatus({
      order_status: o.order_status,
      packing_status: o.packing_status,
      shipping_status: o.shipping_status,
      courier_name: o.courier_name || '',
      tracking_number: o.tracking_number || '',
      admin_notes: o.admin_notes || '',
    });
  };

  const handleSaveOrderStatus = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSavingOrder(true);
    setModalNotice(null);
    try {
      await orderService.updateOrder(selectedOrder.id, editStatus);
      toast.success(`Order ${selectedOrder.order_number} updated.`);
      setModalNotice({ type: 'success', text: 'Order status and fulfilment details saved.' });
      await load(false);
    } catch (err) {
      toast.error(err.message);
      setModalNotice({ type: 'error', text: err.message });
    } finally {
      setSavingOrder(false);
    }
  };

  const handleConfirmCancelOrder = async () => {
    if (!selectedOrder) return;
    setCancellingOrder(true);
    setModalNotice(null);
    try {
      const cancelled = await orderService.cancelOrder(
        selectedOrder.id,
        restockOnCancel,
        'Cancelled by administrator'
      );
      toast.success(`Order ${selectedOrder.order_number} cancelled.`);
      setConfirmCancelOpen(false);
      setEditStatus((prev) => ({
        ...prev,
        order_status: cancelled?.order_status || 'cancelled',
        admin_notes: cancelled?.admin_notes ?? prev.admin_notes,
      }));
      setModalNotice({
        type: 'success',
        text: restockOnCancel
          ? 'Order cancelled and ordered stock restored to inventory.'
          : 'Order cancelled without restocking inventory.',
      });
      await load(false);
    } catch (err) {
      toast.error(err.message);
      setModalNotice({ type: 'error', text: err.message });
    } finally {
      setCancellingOrder(false);
    }
  };

  const filtered = orders.filter((o) => {
    const matchesStatus = statusFilter === 'all' || o.order_status === statusFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      o.order_number.toLowerCase().includes(q) ||
      (o.customer?.email || '').toLowerCase().includes(q) ||
      (o.customer?.full_name || '').toLowerCase().includes(q);
    const createdDate = o.created_at ? o.created_at.slice(0, 10) : '';
    const matchesFrom = !dateFrom || createdDate >= dateFrom;
    const matchesTo = !dateTo || createdDate <= dateTo;
    return matchesStatus && matchesSearch && matchesFrom && matchesTo;
  });

  const selectedPayment = selectedOrder?.payments?.[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders, Returns & Invoices"
        description="Inspect variant snapshots, filter by date/status, update fulfillment/refund status, and print receipts."
      />

      <Card className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <input
          type="search"
          placeholder="Search order # or customer..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-xl border border-ed-border bg-ed-surface-raised px-3.5 py-2 text-sm text-ed-primary placeholder:text-ed-muted focus:border-ed-accent-light focus:outline-none"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by order status"
          className="rounded-xl border border-ed-border bg-ed-surface-raised px-3.5 py-2 text-sm text-ed-primary focus:border-ed-accent-light focus:outline-none"
        >
          <option value="all">All Statuses</option>
          {['pending', 'confirmed', 'processing', 'packed', 'shipped', 'delivered', 'cancelled', 'returned'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          aria-label="From date"
          className="rounded-xl border border-ed-border bg-ed-surface-raised px-3.5 py-2 text-sm text-ed-primary focus:border-ed-accent-light focus:outline-none"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          aria-label="To date"
          className="rounded-xl border border-ed-border bg-ed-surface-raised px-3.5 py-2 text-sm text-ed-primary focus:border-ed-accent-light focus:outline-none"
        />
      </Card>

      {loading ? (
        <LoadingState />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No orders recorded yet"
          description="Orders placed by customers will appear here with immutable variant & pricing snapshots."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ed-canvas-soft border-b border-ed-border text-xs uppercase text-ed-muted">
                <tr>
                  <th className="py-3 px-4 text-left">Order #</th>
                  <th className="py-3 px-4 text-left">Customer</th>
                  <th className="py-3 px-4 text-left">Payment / Refund</th>
                  <th className="py-3 px-4 text-left">Total</th>
                  <th className="py-3 px-4 text-left">Order / Shipping</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ed-border/70">
                {filtered.map((o) => {
                  const payment = o.payments?.[0];
                  return (
                    <tr key={o.id} className="hover:bg-ed-surface-raised/60">
                      <td className="py-3 px-4">
                        <div className="font-mono font-semibold text-ed-primary">{o.order_number}</div>
                        <div className="text-xs text-ed-muted">{formatDate(o.created_at, true)}</div>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <div className="font-medium text-ed-primary">{o.customer?.full_name || '—'}</div>
                        <div className="text-ed-muted">{o.customer?.email}</div>
                      </td>
                      <td className="py-3 px-4 text-xs space-y-1">
                        {payment ? (
                          <>
                            <StatusBadge status={payment.status} />
                            {payment.is_simulated && <Badge tone="warning">Simulated</Badge>}
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-4 font-semibold tabular-nums text-ed-primary">{formatINR(o.total_amount)}</td>
                      <td className="py-3 px-4 space-x-1">
                        <StatusBadge status={o.order_status} />
                        <StatusBadge status={o.shipping_status} />
                      </td>
                      <td className="py-3 px-4 text-right space-x-1">
                        <Button variant="ghost" size="sm" onClick={() => openOrder(o)} title="Inspect Order">
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            openPrintableInvoice({
                              order: o,
                              items: o.items || [],
                              payments: o.payments || [],
                              storeProfile: businessSettings.store_profile || {},
                              taxSettings: taxSettings || {},
                            })
                          }
                          title="Print Receipt / Invoice"
                        >
                          <Printer className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Order ${selectedOrder?.order_number || ''}`}
        subtitle={`Placed on ${formatDate(selectedOrder?.created_at, true)}`}
        maxWidth="max-w-4xl"
      >
        {selectedOrder && (
          <div className="space-y-6">
            {modalNotice && (
              <div
                role="status"
                className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
                  modalNotice.type === 'error'
                    ? 'bg-ed-error/10 border-ed-error/40 text-ed-error'
                    : 'bg-ed-success/10 border-ed-success/40 text-ed-success'
                }`}
              >
                {modalNotice.text}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-ed-surface-raised p-4 rounded-xl border border-ed-border">
              <div>
                <div className="font-semibold uppercase text-ed-muted mb-1">Customer & Shipping Address</div>
                <div className="font-medium text-sm text-ed-primary">{selectedOrder.shipping_address_snapshot?.full_name || selectedOrder.customer?.full_name}</div>
                <div className="text-ed-secondary">{selectedOrder.shipping_address_snapshot?.address_line1}</div>
                <div className="text-ed-secondary">{selectedOrder.shipping_address_snapshot?.city}, {selectedOrder.shipping_address_snapshot?.state} {selectedOrder.shipping_address_snapshot?.postal_code}</div>
                <div className="mt-1 text-ed-muted">{selectedOrder.customer?.email}</div>
              </div>
              <div className="text-ed-secondary space-y-0.5">
                <div className="font-semibold uppercase text-ed-muted mb-1">Totals & Tax Snapshot</div>
                <div>Subtotal: {formatINR(selectedOrder.subtotal)}</div>
                <div>Discount: -{formatINR(selectedOrder.discount_amount)}</div>
                <div>Shipping ({selectedOrder.shipping_method_name}): {formatINR(selectedOrder.shipping_charge)}</div>
                <div>Tax (CGST/SGST/IGST): {formatINR(selectedOrder.tax_amount)}</div>
                <div className="font-bold text-sm text-ed-accent-light mt-1">Total: {formatINR(selectedOrder.total_amount)}</div>
              </div>
            </div>

            <div>
              <h3 className="font-serif text-base text-ed-primary mb-2">Ordered Items (Immutable Snapshot)</h3>
              <div className="border border-ed-border rounded-xl overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-ed-canvas-soft border-b border-ed-border uppercase text-ed-muted">
                    <tr>
                      <th className="py-2 px-3 text-left">Product</th>
                      <th className="py-2 px-3 text-left">SKU</th>
                      <th className="py-2 px-3 text-left">Size / Colour</th>
                      <th className="py-2 px-3 text-right">Qty</th>
                      <th className="py-2 px-3 text-right">Unit Price</th>
                      <th className="py-2 px-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ed-border/70">
                    {(selectedOrder.items || []).map((item) => (
                      <tr key={item.id}>
                        <td className="py-2 px-3 font-medium text-ed-primary">{item.product_name}</td>
                        <td className="py-2 px-3 font-mono text-ed-muted">{item.sku}</td>
                        <td className="py-2 px-3 text-ed-secondary">{item.size_label} / {item.colour_name}</td>
                        <td className="py-2 px-3 text-right text-ed-primary tabular-nums">{item.quantity}</td>
                        <td className="py-2 px-3 text-right text-ed-secondary tabular-nums">{formatINR(item.unit_price)}</td>
                        <td className="py-2 px-3 text-right font-semibold text-ed-primary tabular-nums">{formatINR(item.line_total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {selectedPayment && (
              <div className="border-t border-ed-border pt-4 flex flex-wrap items-end justify-between gap-4">
                <div className="text-xs text-ed-secondary space-y-1">
                  <span className="uppercase text-ed-muted block">Payment & Refund Status</span>
                  <div className="flex items-center gap-2">
                    <span className="text-ed-primary font-medium">{selectedPayment.payment_method}</span>
                    <StatusBadge status={selectedPayment.status} />
                    {selectedPayment.is_simulated && <Badge tone="warning">Simulated Test</Badge>}
                  </div>
                  {selectedPayment.gateway_payment_id && (
                    <div className="text-[11px] font-mono text-ed-muted">
                      Gateway Payment: {selectedPayment.gateway_payment_id}
                      {selectedPayment.gateway_order_id ? ` · Order: ${selectedPayment.gateway_order_id}` : ''}
                    </div>
                  )}
                </div>
                <Select
                  label="Update Payment / Refund Status"
                  value={selectedPayment.status}
                  disabled={savingPayment}
                  onChange={async (e) => {
                    const nextStatus = e.target.value;
                    setSavingPayment(true);
                    setModalNotice(null);
                    try {
                      await orderService.updatePaymentStatus(selectedPayment.id, nextStatus);
                      toast.success('Payment / refund status updated.');
                      setModalNotice({ type: 'success', text: `Payment status updated to "${nextStatus}".` });
                      await load(false);
                    } catch (err) {
                      toast.error(err.message);
                      setModalNotice({ type: 'error', text: err.message });
                    } finally {
                      setSavingPayment(false);
                    }
                  }}
                  className="w-56"
                >
                  {['pending', 'paid', 'cod_pending', 'cod_collected', 'failed', 'refunded'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
              </div>
            )}

            <form onSubmit={handleSaveOrderStatus} className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-ed-border pt-4">
              <Select label="Order Status" value={editStatus.order_status} onChange={(e) => setEditStatus((p) => ({ ...p, order_status: e.target.value }))}>
                {['pending', 'confirmed', 'processing', 'packed', 'shipped', 'delivered', 'cancelled', 'returned'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
              <Select label="Packing Status" value={editStatus.packing_status} onChange={(e) => setEditStatus((p) => ({ ...p, packing_status: e.target.value }))}>
                {['unpacked', 'packing', 'packed'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
              <Select label="Shipping Status" value={editStatus.shipping_status} onChange={(e) => setEditStatus((p) => ({ ...p, shipping_status: e.target.value }))}>
                {['not_shipped', 'dispatched', 'in_transit', 'out_for_delivery', 'delivered'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
              <Input label="Courier Partner" value={editStatus.courier_name} onChange={(e) => setEditStatus((p) => ({ ...p, courier_name: e.target.value }))} />
              <Input label="Tracking Number" value={editStatus.tracking_number} onChange={(e) => setEditStatus((p) => ({ ...p, tracking_number: e.target.value }))} />
              <Input label="Admin Notes" value={editStatus.admin_notes} onChange={(e) => setEditStatus((p) => ({ ...p, admin_notes: e.target.value }))} />
              <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-2 pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() =>
                    openPrintableInvoice({
                      order: selectedOrder,
                      items: selectedOrder.items || [],
                      payments: selectedOrder.payments || [],
                      storeProfile: businessSettings.store_profile || {},
                      taxSettings: taxSettings || {},
                    })
                  }
                >
                  <Printer className="w-4 h-4" /> Print Receipt
                </Button>
                <div className="flex items-center gap-2">
                  {selectedOrder.order_status !== 'cancelled' && (
                    <Button
                      type="button"
                      variant="danger"
                      disabled={savingOrder || cancellingOrder}
                      onClick={() => setConfirmCancelOpen((prev) => !prev)}
                    >
                      <XCircle className="w-4 h-4" /> Cancel Order
                    </Button>
                  )}
                  <Button type="submit" variant="primary" loading={savingOrder} disabled={cancellingOrder}>
                    Update Order
                  </Button>
                </div>
              </div>
              {confirmCancelOpen && selectedOrder.order_status !== 'cancelled' && (
                <div className="sm:col-span-3 rounded-xl border border-ed-error/30 bg-ed-error/5 p-4 space-y-3">
                  <div className="text-xs font-semibold text-ed-error">
                    Confirm cancellation of order {selectedOrder.order_number}?
                  </div>
                  <label className="flex items-center gap-2 text-xs text-ed-secondary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={restockOnCancel}
                      onChange={(e) => setRestockOnCancel(e.target.checked)}
                      className="accent-[#18181B]"
                    />
                    Restore ordered item quantities back to inventory stock
                  </label>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      loading={cancellingOrder}
                      onClick={handleConfirmCancelOrder}
                    >
                      Confirm Cancellation
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={cancellingOrder}
                      onClick={() => setConfirmCancelOpen(false)}
                    >
                      Keep Order
                    </Button>
                  </div>
                </div>
              )}
            </form>

            {(selectedOrder.returns || []).length > 0 && (
              <div className="border-t border-ed-border pt-4 space-y-2">
                <h3 className="font-serif text-base text-ed-primary">Return / Exchange Requests</h3>
                {selectedOrder.returns.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ed-border bg-ed-surface-raised p-3 text-xs">
                    <div>
                      <span className="font-semibold uppercase text-ed-primary">{r.request_type}</span> — {r.reason}
                      <div className="text-ed-muted">{r.condition_notes}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={r.status} />
                      <Select
                        value={r.status}
                        onChange={async (e) => {
                          const nextStatus = e.target.value;
                          try {
                            await orderService.updateReturnRequest(r.id, { status: nextStatus });
                            toast.success('Return request updated.');
                            await load(false);
                          } catch (err) {
                            toast.error(err.message);
                          }
                        }}
                      >
                        {['requested', 'under_review', 'approved', 'rejected', 'completed'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </Select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
