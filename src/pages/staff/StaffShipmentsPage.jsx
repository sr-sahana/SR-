import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Truck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { staffOperationsService } from '../../services/staff/staffOperationsService';
import { formatDate, titleCase } from '../../lib/formatters';
import { StaffAccessDenied } from '../../components/staff/StaffProtectedRoute';
import { Badge, Card, EmptyState, LoadingState, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';

export function StaffShipmentsPage() {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ready');
  const [editing, setEditing] = useState(null);
  const [shippingStatus, setShippingStatus] = useState('dispatched');
  const [courierName, setCourierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const canView = hasPermission(['view_shipments', 'update_shipping', 'assign_courier', 'update_tracking', 'view_orders']);
  const canUpdate = hasPermission(['update_shipping', 'assign_courier', 'update_tracking']);

  const load = useCallback(async () => {
    if (!canView) {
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
  }, [canView, toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (!canView) {
    return <StaffAccessDenied message="You do not have shipment coordination permissions." />;
  }

  const activeOrders = orders.filter((o) => !['cancelled', 'returned'].includes(o.order_status));
  const filtered = activeOrders.filter((o) => {
    if (filter === 'ready') return o.shipping_status === 'not_shipped';
    if (filter === 'in_transit') return ['dispatched', 'in_transit', 'out_for_delivery'].includes(o.shipping_status);
    if (filter === 'delivered') return o.shipping_status === 'delivered';
    return true;
  });

  const openModal = (o) => {
    setEditing(o);
    setShippingStatus(o.shipping_status === 'not_shipped' ? 'dispatched' : o.shipping_status);
    setCourierName(o.courier_name || '');
    setTrackingNumber(o.tracking_number || '');
    setNote('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await staffOperationsService.updateShipment({
        orderId: editing.id,
        shippingStatus,
        courierName,
        trackingNumber,
        note,
      });
      toast.success('Shipment updated and recorded.');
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
        title="Shipments &amp; Dispatch"
        description="Assign couriers, enter tracking IDs, and update parcel dispatch progress without altering payment records."
        actions={
          <Select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="ready">Awaiting Dispatch</option>
            <option value="in_transit">In Transit</option>
            <option value="delivered">Delivered</option>
            <option value="all">All Active Shipments</option>
          </Select>
        }
      />

      {loading ? (
        <LoadingState />
      ) : filtered.length === 0 ? (
        <Card className="p-6">
          <EmptyState icon={Truck} title="No shipments in this queue" description="Orders ready for dispatch or transit updates appear here." />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ed-canvas-soft border-b border-ed-border text-xs uppercase text-ed-muted">
                <tr>
                  <th className="py-3 px-4 text-left">Order</th>
                  <th className="py-3 px-4 text-left">Destination</th>
                  <th className="py-3 px-4 text-left">Packing</th>
                  <th className="py-3 px-4 text-left">Courier &amp; Tracking</th>
                  <th className="py-3 px-4 text-left">Shipping Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ed-border/70">
                {filtered.map((o) => {
                  const addr = o.shipping_address_snapshot || {};
                  return (
                    <tr key={o.id} className="hover:bg-ed-surface-raised/50">
                      <td className="py-3 px-4">
                        <Link to={`/staff/orders/${o.id}`} className="font-semibold text-ed-primary hover:text-ed-accent-light">
                          {o.order_number}
                        </Link>
                        <div className="text-[11px] text-ed-muted">{formatDate(o.created_at)}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-ed-secondary">
                        <div>{addr.recipient_name || o.customer?.full_name}</div>
                        <div className="text-ed-muted">{[addr.city, addr.state, addr.postal_code].filter(Boolean).join(', ')}</div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge tone={o.packing_status === 'packed' ? 'success' : 'warning'}>
                          {titleCase(o.packing_status)}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <div className="text-ed-primary">{o.courier_name || 'Unassigned'}</div>
                        <div className="font-mono text-ed-muted">{o.tracking_number || '—'}</div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge tone={o.shipping_status === 'delivered' ? 'success' : 'gold'}>
                          {titleCase(o.shipping_status)}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {canUpdate && (
                          <Button variant="secondary" size="sm" onClick={() => openModal(o)}>
                            Update Shipment
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={`Dispatch Update: ${editing?.order_number || ''}`}>
        <form onSubmit={handleSave} className="space-y-4">
          <Select label="Shipping Status" value={shippingStatus} onChange={(e) => setShippingStatus(e.target.value)}>
            <option value="not_shipped">Not Shipped</option>
            <option value="dispatched">Dispatched</option>
            <option value="in_transit">In Transit</option>
            <option value="out_for_delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
          </Select>

          <Input
            label="Courier Partner"
            value={courierName}
            onChange={(e) => setCourierName(e.target.value)}
            placeholder="e.g. BlueDart, Delhivery, India Post"
          />

          <Input
            label="Tracking / AWB Number"
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
            placeholder="Enter courier tracking ID"
          />

          <Textarea
            label="Dispatch Note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional handoff or hub remark..."
          />

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Record Shipment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
