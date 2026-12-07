import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Printer, Truck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStoreSettings } from '../../context/StoreSettingsContext';
import { useToast } from '../../context/ToastContext';
import { storefrontService } from '../../services/storefrontService';
import { formatDate, formatINR, titleCase } from '../../lib/formatters';
import { openPrintableInvoice } from '../../lib/invoiceRenderer';
import { EditorialButton } from '../../components/storefront/EditorialPrimitives';

const TRACKING_STEPS = ['pending', 'confirmed', 'processing', 'packed', 'shipped', 'delivered'];

export function AccountOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    storefrontService
      .listCustomerOrders(user.id)
      .then((res) => setOrders(res || []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) {
    return <div className="h-48 rounded-2xl bg-ed-surface border border-ed-border animate-pulse" />;
  }

  if (!orders.length) {
    return (
      <div className="rounded-[24px] bg-ed-surface border border-ed-border p-10 text-center space-y-3">
        <h2 className="font-serif text-2xl text-ed-primary">No orders placed yet</h2>
        <p className="text-sm text-ed-muted">Your completed orders and tracking updates will appear here.</p>
        <Link to="/shop" className="inline-block">
          <EditorialButton variant="primary">Explore Store</EditorialButton>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <div
          key={order.id}
          className="rounded-2xl bg-ed-surface border border-ed-border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-medium text-ed-primary tabular-nums">{order.order_number}</span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-ed-surface-raised border border-ed-border-strong text-ed-accent-light">
                {titleCase(order.order_status)}
              </span>
            </div>
            <p className="text-xs text-ed-muted">
              Placed on {formatDate(order.created_at, true)} • {order.items?.length || 0} items
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-base font-semibold text-ed-primary tabular-nums">{formatINR(order.total_amount)}</span>
            <Link to={`/account/orders/${order.order_number}`}>
              <EditorialButton variant="secondary" size="sm">View & Track</EditorialButton>
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}

export function OrderDetailPage() {
  const { orderNumber } = useParams();
  const { user } = useAuth();
  const { businessSettings } = useStoreSettings();
  const toast = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [requestType, setRequestType] = useState('return');
  const [reason, setReason] = useState('');
  const [submittingReturn, setSubmittingReturn] = useState(false);

  const loadOrder = () => {
    if (!user || !orderNumber) return;
    setLoading(true);
    storefrontService
      .getCustomerOrderByNumber(user.id, orderNumber)
      .then((res) => setOrder(res))
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrder();
  }, [user, orderNumber]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return <div className="h-64 rounded-2xl bg-ed-surface border border-ed-border animate-pulse" />;
  }

  if (!order) {
    return (
      <div className="rounded-2xl bg-ed-surface border border-ed-border p-10 text-center space-y-3">
        <p className="font-serif text-2xl text-ed-primary">Order Not Found</p>
        <Link to="/account/orders" className="text-xs text-ed-accent-light underline">Back to Orders</Link>
      </div>
    );
  }

  const addr = order.shipping_address_snapshot || {};
  const payment = order.payments?.[0];
  const currentStepIdx = TRACKING_STEPS.indexOf(order.order_status);
  const returnPolicy = businessSettings?.return_policy || {};

  const handlePrintReceipt = () => {
    openPrintableInvoice({
      order,
      items: order.items || [],
      payments: order.payments || [],
      storeProfile: businessSettings?.store_profile || {},
      taxSettings: order.tax_snapshot || {},
    });
  };

  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) return;
    setSubmittingReturn(true);
    try {
      await storefrontService.submitReturnRequest({
        orderId: order.id,
        userId: user.id,
        requestType,
        reason: reason.trim(),
      });
      toast.success('Return/exchange request submitted for review.');
      setReason('');
      loadOrder();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingReturn(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-[24px] bg-ed-surface border border-ed-border p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-ed-border pb-4">
          <div>
            <Link to="/account/orders" className="text-xs text-ed-accent-light hover:underline">← Back to Orders</Link>
            <h2 className="font-serif text-2xl text-ed-primary mt-1 tabular-nums">{order.order_number}</h2>
            <p className="text-xs text-ed-muted">Placed on {formatDate(order.created_at, true)}</p>
          </div>
          <EditorialButton variant="secondary" size="sm" onClick={handlePrintReceipt}>
            <Printer className="w-4 h-4" />
            Print Receipt / Invoice
          </EditorialButton>
        </div>

        {/* Tracking Timeline */}
        {order.order_status !== 'cancelled' && order.order_status !== 'returned' ? (
          <div className="space-y-3">
            <p className="text-xs uppercase tracking-[0.18em] text-ed-muted flex items-center gap-2">
              <Truck className="w-4 h-4 text-ed-accent-light" /> Order Progress
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {TRACKING_STEPS.map((step, idx) => {
                const done = currentStepIdx >= idx;
                return (
                  <div
                    key={step}
                    className={`p-2.5 rounded-xl border text-center text-[11px] ${
                      done
                        ? 'bg-ed-surface-raised border-ed-accent-light text-ed-accent-light font-medium'
                        : 'bg-ed-canvas-soft border-ed-border text-ed-muted'
                    }`}
                  >
                    {titleCase(step)}
                  </div>
                );
              })}
            </div>
            {(order.courier_name || order.tracking_number) && (
              <p className="text-xs text-ed-secondary">
                Courier: <strong className="text-ed-primary">{order.courier_name || 'Assigned'}</strong> • Tracking #:{' '}
                <strong className="text-ed-primary tabular-nums">{order.tracking_number || 'Pending'}</strong>
              </p>
            )}
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-ed-error/10 border border-ed-error/40 text-xs text-ed-error">
            Order Status: {titleCase(order.order_status)}
          </div>
        )}

        {/* Line Items */}
        <div className="space-y-3 pt-2">
          {(order.items || []).map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-4 p-3 rounded-xl bg-ed-surface-raised border border-ed-border text-xs">
              <div>
                <p className="text-sm font-medium text-ed-primary">{item.product_name}</p>
                <p className="text-ed-muted mt-0.5">
                  Size {item.size_label} • {item.colour_name} • Qty {item.quantity} • SKU {item.sku}
                </p>
              </div>
              <span className="text-sm font-semibold text-ed-primary tabular-nums">{formatINR(item.line_total)}</span>
            </div>
          ))}
        </div>

        {/* Summary & Address */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-ed-border text-xs text-ed-secondary">
          <div className="space-y-1">
            <p className="text-ed-muted uppercase tracking-wider mb-1">Delivery Address</p>
            <p className="text-ed-primary font-medium">{addr.full_name}</p>
            <p>{addr.address_line1} {addr.address_line2}</p>
            <p>{addr.city}, {addr.state} — {addr.postal_code}</p>
            <p>{addr.phone}</p>
          </div>
          <div className="space-y-1.5">
            <p className="text-ed-muted uppercase tracking-wider mb-1">Payment & Totals</p>
            <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{formatINR(order.subtotal)}</span></div>
            {Number(order.discount_amount) > 0 && (
              <div className="flex justify-between text-ed-success"><span>Discount</span><span className="tabular-nums">-{formatINR(order.discount_amount)}</span></div>
            )}
            <div className="flex justify-between"><span>Shipping ({order.shipping_method_name})</span><span className="tabular-nums">{formatINR(order.shipping_charge)}</span></div>
            <div className="flex justify-between text-sm font-semibold text-ed-primary pt-1 border-t border-ed-border">
              <span>Total</span><span className="tabular-nums">{formatINR(order.total_amount)}</span>
            </div>
            {payment && (
              <div className="text-ed-muted pt-1 space-y-0.5">
                <p>
                  Payment: {titleCase(payment.payment_method)} ({titleCase(payment.status)})
                  {payment.is_simulated ? ' [SIMULATED TEST]' : ''}
                </p>
                {payment.gateway_payment_id && (
                  <p className="font-mono text-[11px] text-ed-secondary">
                    Transaction ID: {payment.gateway_payment_id}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Return / Exchange Request Section */}
      {order.order_status === 'delivered' && (
        <div className="rounded-[24px] bg-ed-surface border border-ed-border p-6 space-y-4">
          <h3 className="font-serif text-xl text-ed-primary">Return or Exchange Request</h3>
          {!returnPolicy.returns_enabled && (
            <p className="text-xs text-ed-muted">
              Note: Store return policy is pending final confirmation; submitted requests are reviewed by our team.
            </p>
          )}
          <form onSubmit={handleReturnSubmit} className="space-y-3">
            <div className="flex gap-3">
              {['return', 'exchange'].map((t) => (
                <label key={t} className="flex items-center gap-2 text-xs text-ed-secondary cursor-pointer">
                  <input
                    type="radio"
                    name="req_type"
                    checked={requestType === t}
                    onChange={() => setRequestType(t)}
                    className="accent-[#C99A58]"
                  />
                  <span className="capitalize">{t}</span>
                </label>
              ))}
            </div>
            <textarea
              rows={2}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason for return or size exchange..."
              className="w-full p-3 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
            />
            <EditorialButton type="submit" variant="outlineGold" size="sm" loading={submittingReturn}>
              Submit Request
            </EditorialButton>
          </form>

          {(order.returns || []).length > 0 && (
            <div className="pt-3 border-t border-ed-border space-y-2">
              <p className="text-xs text-ed-muted">Existing Requests</p>
              {order.returns.map((ret) => (
                <div key={ret.id} className="p-3 rounded-xl bg-ed-surface-raised text-xs flex justify-between">
                  <span>{titleCase(ret.request_type)}: {ret.reason}</span>
                  <span className="text-ed-accent-light">{titleCase(ret.status)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
