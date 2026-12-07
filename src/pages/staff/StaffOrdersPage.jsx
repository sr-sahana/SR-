import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, PackageCheck, ShoppingBag } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { staffOperationsService } from '../../services/staff/staffOperationsService';
import { VALID_ORDER_TRANSITIONS } from '../../utils/permissions';
import { formatDate, titleCase } from '../../lib/formatters';
import { StaffAccessDenied } from '../../components/staff/StaffProtectedRoute';
import { Badge, Card, EmptyState, LoadingState, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormControls';

export function StaffOrdersPage({ mode = 'orders' }) {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(mode === 'packing' ? 'unpacked' : 'all');

  const isPackingMode = mode === 'packing';
  const canAccess = isPackingMode
    ? hasPermission(['update_packing'])
    : hasPermission(['view_orders', 'view_assigned_orders']);

  const load = useCallback(async () => {
    if (!canAccess) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setOrders(await staffOperationsService.listOrders());
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [canAccess, toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (!canAccess) {
    return <StaffAccessDenied message="You do not have permission to view or process orders." />;
  }

  const filtered = orders.filter((o) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      o.order_number?.toLowerCase().includes(q) ||
      o.customer?.full_name?.toLowerCase().includes(q) ||
      o.customer?.email?.toLowerCase().includes(q);
    if (!matchesSearch) return false;

    if (isPackingMode) {
      if (o.order_status === 'cancelled' || o.order_status === 'returned') return false;
      if (statusFilter === 'all') return true;
      return o.packing_status === statusFilter;
    }
    return statusFilter === 'all' || o.order_status === statusFilter;
  });

  const handleQuickPack = async (orderId, packingStatus) => {
    try {
      await staffOperationsService.updateOrderWorkflow({ orderId, packingStatus });
      toast.success(`Packing updated to ${titleCase(packingStatus)}.`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={isPackingMode ? 'Packing Queue' : 'Order Fulfillment'}
        description={
          isPackingMode
            ? 'Verify ordered sizes/colours and mark parcels packed for courier handoff.'
            : 'Inspect authorized customer orders, process fulfillment states, and manage operational notes.'
        }
      />

      <Card className="p-4 flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <Input
            placeholder="Search by order number, customer name, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="w-full sm:w-52">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            {isPackingMode ? (
              <>
                <option value="unpacked">Unpacked</option>
                <option value="packing">Packing</option>
                <option value="packed">Packed</option>
              </>
            ) : (
              <>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="processing">Processing</option>
                <option value="packed">Packed</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </>
            )}
          </Select>
        </div>
      </Card>

      {loading ? (
        <LoadingState />
      ) : filtered.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            icon={isPackingMode ? PackageCheck : ShoppingBag}
            title="No matching orders"
            description="Orders within your authorized scope will appear here."
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ed-canvas-soft border-b border-ed-border text-xs uppercase text-ed-muted">
                <tr>
                  <th className="py-3 px-4 text-left">Order</th>
                  <th className="py-3 px-4 text-left">Customer</th>
                  <th className="py-3 px-4 text-left">Items</th>
                  <th className="py-3 px-4 text-left">Order Status</th>
                  <th className="py-3 px-4 text-left">Packing</th>
                  <th className="py-3 px-4 text-left">Shipping</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ed-border/70">
                {filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-ed-surface-raised/50">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-ed-primary">{o.order_number}</div>
                      <div className="text-[11px] text-ed-muted">{formatDate(o.created_at, true)}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-ed-primary">{o.customer?.full_name || 'Customer'}</div>
                      <div className="text-xs text-ed-muted">{o.shipping_address_snapshot?.city || ''}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-ed-secondary">
                      {(o.items || []).reduce((acc, i) => acc + i.quantity, 0)} unit(s)
                    </td>
                    <td className="py-3 px-4">
                      <Badge tone={o.order_status === 'cancelled' ? 'danger' : o.order_status === 'delivered' ? 'success' : 'gold'}>
                        {titleCase(o.order_status)}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <Badge tone={o.packing_status === 'packed' ? 'success' : 'neutral'}>
                        {titleCase(o.packing_status)}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-xs text-ed-secondary">{titleCase(o.shipping_status)}</td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      {isPackingMode && o.packing_status !== 'packed' && (
                        <Button
                          variant="gold"
                          size="sm"
                          onClick={() => handleQuickPack(o.id, o.packing_status === 'unpacked' ? 'packing' : 'packed')}
                        >
                          {o.packing_status === 'unpacked' ? 'Start Packing' : 'Mark Packed'}
                        </Button>
                      )}
                      <Link to={`/staff/orders/${o.id}`}>
                        <Button variant="secondary" size="sm">Open</Button>
                      </Link>
                    </td>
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

export function StaffOrderDetailsPage() {
  const { id } = useParams();
  const { hasPermission } = useAuth();
  const toast = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [nextStatus, setNextStatus] = useState('');
  const [packingStatus, setPackingStatus] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const canView = hasPermission(['view_orders', 'view_assigned_orders', 'update_packing', 'view_shipments']);
  const canProcess = hasPermission(['process_orders', 'update_order_status']);
  const canPack = hasPermission(['update_packing']);
  const canCancel = hasPermission(['cancel_orders']);

  const load = useCallback(async () => {
    if (!canView || !id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await staffOperationsService.getOrderDetail(id);
      setOrder(data);
      setNextStatus(data.order_status);
      setPackingStatus(data.packing_status);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [canView, id, toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (!canView) {
    return <StaffAccessDenied message="You do not have permission to view order details." />;
  }

  if (loading) return <LoadingState />;
  if (!order) {
    return (
      <Card className="p-6 text-center space-y-3">
        <p className="text-ed-primary font-serif text-lg">Order Not Found or Unauthorized</p>
        <Link to="/staff/orders">
          <Button variant="secondary" size="sm">Back to Orders</Button>
        </Link>
      </Card>
    );
  }

  const allowedTransitions = VALID_ORDER_TRANSITIONS[order.order_status] || [];
  const addr = order.shipping_address_snapshot || {};

  const handleSaveWorkflow = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await staffOperationsService.updateOrderWorkflow({
        orderId: order.id,
        orderStatus: nextStatus !== order.order_status ? nextStatus : null,
        packingStatus: packingStatus !== order.packing_status ? packingStatus : null,
        note: note.trim() || null,
      });
      setNote('');
      toast.success('Order workflow updated and logged.');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!window.confirm(`Cancel order ${order.order_number} and restock variant inventory?`)) return;
    setSaving(true);
    try {
      await staffOperationsService.cancelOrder({ orderId: order.id, restock: true, reason: note || 'Cancelled by authorized staff' });
      toast.success('Order cancelled and stock restored.');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/staff/orders">
          <Button variant="ghost" size="sm"><ArrowLeft className="w-4 h-4" /> Back to Orders</Button>
        </Link>
      </div>

      <PageHeader
        title={`Order ${order.order_number}`}
        description={`Placed ${formatDate(order.created_at, true)} • Shipping: ${order.shipping_method_name || 'Standard'}`}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone="gold">{titleCase(order.order_status)}</Badge>
            <Badge tone="neutral">{titleCase(order.packing_status)}</Badge>
            <Badge tone="neutral">{titleCase(order.shipping_status)}</Badge>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-5 space-y-4">
            <h2 className="font-serif text-lg text-ed-primary">Ordered Items ({order.items?.length || 0})</h2>
            <div className="divide-y divide-ed-border/70">
              {(order.items || []).map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                  <div>
                    <div className="font-medium text-ed-primary">{item.product_name}</div>
                    <div className="text-xs text-ed-muted">
                      SKU: <span className="font-mono">{item.sku}</span> • Size {item.size_label} • {item.colour_name}
                    </div>
                  </div>
                  <Badge tone="gold">Qty: {item.quantity}</Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="font-serif text-lg text-ed-primary">Delivery Snapshot</h2>
            <div className="text-sm text-ed-secondary space-y-1">
              <div className="font-medium text-ed-primary">{addr.recipient_name || order.customer?.full_name || 'Recipient'}</div>
              <div>{addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}</div>
              <div>{[addr.city, addr.state, addr.postal_code].filter(Boolean).join(', ')}</div>
              {addr.phone && <div className="text-xs text-ed-muted">Phone: {addr.phone}</div>}
              {order.customer_notes && (
                <div className="mt-2 p-3 rounded-xl bg-ed-surface-raised border border-ed-border text-xs">
                  <strong className="text-ed-accent-light">Customer Note:</strong> {order.customer_notes}
                </div>
              )}
              {order.admin_notes && (
                <div className="mt-2 p-3 rounded-xl bg-ed-surface-raised border border-ed-border text-xs whitespace-pre-line">
                  <strong className="text-ed-secondary">Internal Notes:</strong>{'\n'}{order.admin_notes}
                </div>
              )}
            </div>
          </Card>

          {(order.shipmentEvents || []).length > 0 && (
            <Card className="p-5 space-y-3">
              <h2 className="font-serif text-lg text-ed-primary">Shipment History</h2>
              <div className="divide-y divide-ed-border/70 text-xs">
                {order.shipmentEvents.map((ev) => (
                  <div key={ev.id} className="py-2 flex justify-between gap-3">
                    <div>
                      <span className="font-semibold text-ed-primary">{titleCase(ev.shipping_status)}</span>
                      {ev.courier_name && <span className="text-ed-secondary"> • {ev.courier_name}</span>}
                      {ev.tracking_number && <span className="font-mono text-ed-accent-light"> ({ev.tracking_number})</span>}
                      {ev.note && <p className="text-ed-muted mt-0.5">{ev.note}</p>}
                    </div>
                    <span className="text-ed-muted whitespace-nowrap">{formatDate(ev.created_at, true)}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {(canProcess || canPack || canCancel) && (
            <Card className="p-5 space-y-4">
              <h2 className="font-serif text-lg text-ed-primary">Fulfillment Controls</h2>
              <form onSubmit={handleSaveWorkflow} className="space-y-4">
                {canProcess && (
                  <Select
                    label="Order Status"
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    disabled={order.order_status === 'cancelled' || order.order_status === 'delivered'}
                  >
                    <option value={order.order_status}>{titleCase(order.order_status)} (Current)</option>
                    {allowedTransitions.map((st) => (
                      <option key={st} value={st}>{titleCase(st)}</option>
                    ))}
                  </Select>
                )}

                {canPack && (
                  <Select
                    label="Packing Status"
                    value={packingStatus}
                    onChange={(e) => setPackingStatus(e.target.value)}
                    disabled={order.order_status === 'cancelled'}
                  >
                    <option value="unpacked">Unpacked</option>
                    <option value="packing">Packing</option>
                    <option value="packed">Packed</option>
                  </Select>
                )}

                <Textarea
                  label="Internal Operational Note"
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional packing / dispatch verification note..."
                />

                <Button type="submit" variant="primary" className="w-full" loading={saving}>
                  Save Order Update
                </Button>
              </form>

              {canCancel && !['cancelled', 'shipped', 'delivered'].includes(order.order_status) && (
                <div className="pt-3 border-t border-ed-border">
                  <Button variant="danger" size="sm" className="w-full" onClick={handleCancelOrder} loading={saving}>
                    Cancel Order &amp; Restock
                  </Button>
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
