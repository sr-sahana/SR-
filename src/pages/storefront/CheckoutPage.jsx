import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, CreditCard, Lock, ShieldAlert, ShieldCheck, Tag } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useStoreSettings } from '../../context/StoreSettingsContext';
import { useToast } from '../../context/ToastContext';
import { storefrontService } from '../../services/storefrontService';
import { paymentService } from '../../services/paymentService';
import { loadRazorpayScript } from '../../lib/razorpay';
import { formatINR } from '../../lib/formatters';
import { EditorialButton } from '../../components/storefront/EditorialPrimitives';

const PAYMENT_OPTIONS = [
  {
    id: 'razorpay',
    label: 'Pay Online via Razorpay (UPI / Cards / NetBanking)',
    badge: 'RAZORPAY GATEWAY',
    simulated: false,
    gateway: true,
  },
  { id: 'cod', label: 'Cash on Delivery (COD)', badge: 'Pay on delivery', simulated: false },
  { id: 'simulated_upi', label: 'UPI (Demo Test Payment)', badge: 'TEST TRANSACTION', simulated: true },
  { id: 'simulated_gpay', label: 'Google Pay (Demo Test Payment)', badge: 'TEST TRANSACTION', simulated: true },
  { id: 'simulated_phonepe', label: 'PhonePe (Demo Test Payment)', badge: 'TEST TRANSACTION', simulated: true },
  { id: 'simulated_card', label: 'Debit / Credit Card (Demo Test Payment)', badge: 'TEST TRANSACTION', simulated: true },
  { id: 'simulated_netbanking', label: 'Net Banking (Demo Test Payment)', badge: 'TEST TRANSACTION', simulated: true },
];

const EMPTY_ADDRESS = {
  full_name: '',
  phone: '',
  address_line1: '',
  address_line2: '',
  city: '',
  state: 'Karnataka',
  postal_code: '',
  country: 'India',
  address_type: 'home',
};

export function CheckoutPage() {
  const { user, profile, loading: authLoading } = useAuth();
  const { items, refreshCart } = useCart();
  const { shippingMethods } = useStoreSettings();
  const toast = useToast();
  const navigate = useNavigate();

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('new');
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS);
  const [saveAddressForLater, setSaveAddressForLater] = useState(true);
  const [shippingMethodId, setShippingMethodId] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponError, setCouponError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [paymentTouched, setPaymentTouched] = useState(false);
  const [razorpayConfig, setRazorpayConfig] = useState({
    loading: true,
    razorpayConfigured: false,
    keyId: null,
    mode: null,
  });
  const [customerNotes, setCustomerNotes] = useState('');

  const [quote, setQuote] = useState(null);
  const [quoting, setQuoting] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  const checkRazorpayConfig = useCallback(async () => {
    setRazorpayConfig((prev) => ({ ...prev, loading: true }));
    try {
      const cfg = await paymentService.getPaymentConfig();
      const configured = Boolean(cfg?.razorpayConfigured);
      setRazorpayConfig({
        loading: false,
        razorpayConfigured: configured,
        keyId: cfg?.keyId || null,
        mode: cfg?.mode || null,
      });
      if (configured && !paymentTouched) {
        setPaymentMethod('razorpay');
      }
    } catch {
      setRazorpayConfig({
        loading: false,
        razorpayConfigured: false,
        keyId: null,
        mode: null,
      });
    }
  }, [paymentTouched]);

  useEffect(() => {
    checkRazorpayConfig();
  }, [checkRazorpayConfig]);

  useEffect(() => {
    if (shippingMethods.length && !shippingMethodId) {
      setShippingMethodId(shippingMethods[0].id);
    }
  }, [shippingMethods, shippingMethodId]);

  useEffect(() => {
    if (!user) return;
    storefrontService
      .listAddresses(user.id)
      .then((list) => {
        setSavedAddresses(list || []);
        const def = list?.find((a) => a.is_default) || list?.[0];
        if (def) {
          setSelectedAddressId(def.id);
        } else {
          setAddressForm((prev) => ({
            ...prev,
            full_name: profile?.full_name || '',
            phone: profile?.phone || '',
          }));
        }
      })
      .catch(() => {});
  }, [user, profile]);

  const activeAddress =
    selectedAddressId !== 'new'
      ? savedAddresses.find((a) => a.id === selectedAddressId) || addressForm
      : addressForm;

  const loadQuote = useCallback(async () => {
    if (!items.length) {
      setQuote(null);
      return;
    }
    setQuoting(true);
    try {
      const res = await storefrontService.previewCheckoutQuote({
        items: items.map((i) => ({ variant_id: i.variant_id, quantity: i.quantity })),
        shippingMethodId: shippingMethodId || null,
        couponCode: appliedCoupon || null,
        destinationState: activeAddress?.state || 'Karnataka',
      });
      setQuote(res);
      setCouponError('');
    } catch (err) {
      if (appliedCoupon) {
        setCouponError(err.message);
        setAppliedCoupon('');
      }
    } finally {
      setQuoting(false);
    }
  }, [items, shippingMethodId, appliedCoupon, activeAddress?.state]);

  useEffect(() => {
    loadQuote();
  }, [loadQuote]);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponError('');
    try {
      const res = await storefrontService.previewCheckoutQuote({
        items: items.map((i) => ({ variant_id: i.variant_id, quantity: i.quantity })),
        shippingMethodId: shippingMethodId || null,
        couponCode: code,
        destinationState: activeAddress?.state || 'Karnataka',
      });
      setAppliedCoupon(code);
      setQuote(res);
      toast.success(`Coupon ${code} applied.`);
    } catch (err) {
      setCouponError(err.message);
    }
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login?redirect=/checkout');
      return;
    }
    if (!items.length) {
      toast.error('Your bag is empty.');
      return;
    }

    const addr = activeAddress;
    if (!addr.full_name?.trim() || !addr.phone?.trim() || !addr.address_line1?.trim() || !addr.city?.trim() || !addr.state?.trim() || !addr.postal_code?.trim()) {
      toast.error('Please complete all required delivery address fields.');
      return;
    }

    setPlacingOrder(true);
    try {
      if (selectedAddressId === 'new' && saveAddressForLater) {
        await storefrontService.saveAddress(user.id, {
          ...addr,
          is_default: savedAddresses.length === 0,
        });
      }

      const checkoutPayload = {
        items: items.map((i) => ({ variant_id: i.variant_id, quantity: i.quantity })),
        shippingAddress: {
          full_name: addr.full_name,
          phone: addr.phone,
          address_line1: addr.address_line1,
          address_line2: addr.address_line2 || '',
          city: addr.city,
          state: addr.state,
          postal_code: addr.postal_code,
          country: addr.country || 'India',
        },
        shippingMethodId: shippingMethodId || null,
        couponCode: appliedCoupon || null,
        customerNotes,
      };

      if (paymentMethod === 'razorpay') {
        if (!razorpayConfig.razorpayConfigured) {
          throw new Error(
            'Razorpay gateway is currently unavailable. Please ensure the backend payment server is running.'
          );
        }

        await loadRazorpayScript();
        const rzpOrder = await paymentService.createRazorpayOrder(checkoutPayload);

        let settled = false;
        const rzp = new window.Razorpay({
          key: rzpOrder.keyId,
          amount: rzpOrder.amount,
          currency: rzpOrder.currency || 'INR',
          name: 'SR Clothing',
          description: `Order Payment (${rzpOrder.receipt})`,
          order_id: rzpOrder.razorpayOrderId,
          prefill: {
            name: rzpOrder.prefill?.name || addr.full_name,
            email: rzpOrder.prefill?.email || user.email || '',
            contact: rzpOrder.prefill?.contact || addr.phone,
          },
          notes: {
            receipt: rzpOrder.receipt,
          },
          theme: {
            color: '#C99A58',
          },
          modal: {
            ondismiss: () => {
              if (!settled) {
                setPlacingOrder(false);
                toast.info('Payment window closed. Your shopping bag is preserved.');
              }
            },
          },
          handler: async (response) => {
            settled = true;
            setVerifyingPayment(true);
            try {
              const verified = await paymentService.verifyRazorpayPayment({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                checkoutPayload,
              });
              setConfirmation(verified);
              await refreshCart();
              toast.success(`Payment verified! Order ${verified.order_number} confirmed.`);
            } catch (verifyErr) {
              toast.error(verifyErr.message || 'Payment verification failed.');
            } finally {
              setVerifyingPayment(false);
              setPlacingOrder(false);
            }
          },
        });

        rzp.on('payment.failed', (failure) => {
          if (settled) return;
          settled = true;
          const desc =
            failure?.error?.description ||
            failure?.error?.reason ||
            'Payment failed in Razorpay Checkout.';
          paymentService
            .reportRazorpayFailure({
              razorpay_order_id: rzpOrder.razorpayOrderId,
              razorpay_payment_id: failure?.error?.metadata?.payment_id || null,
              reason: desc,
            })
            .catch(() => {});
          setPlacingOrder(false);
          toast.error(desc);
        });

        rzp.open();
        return;
      }

      const result = await storefrontService.placeOrder({
        ...checkoutPayload,
        paymentMethod,
      });

      setConfirmation(result);
      await refreshCart();
      toast.success(`Order ${result.order_number} placed!`);
      setPlacingOrder(false);
    } catch (err) {
      toast.error(err.message);
      setPlacingOrder(false);
    }
  };

  if (confirmation) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="rounded-[24px] bg-ed-surface border border-ed-border p-8 sm:p-10 text-center space-y-5 shadow-ed">
          <div className="w-14 h-14 mx-auto rounded-full bg-ed-success/15 border border-ed-success/40 flex items-center justify-center text-ed-success">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <p className="text-xs uppercase tracking-[0.2em] text-ed-accent-light">Order Confirmed</p>
          <h1 className="font-serif text-3xl sm:text-4xl text-ed-primary">Thank you for shopping with SR Clothing</h1>
          <p className="text-sm text-ed-secondary">
            Order Number: <strong className="text-ed-primary tabular-nums">{confirmation.order_number}</strong>
          </p>
          <div className="p-4 rounded-2xl bg-ed-surface-raised border border-ed-border text-xs text-ed-secondary space-y-1">
            <p>
              Total Amount: <strong className="text-ed-primary tabular-nums">{formatINR(confirmation.total_amount)}</strong>
            </p>
            <p>
              Order Status: <strong className="capitalize text-ed-accent-light">{confirmation.order_status}</strong> • Payment:{' '}
              <strong className="uppercase">{confirmation.payment_status.replace(/_/g, ' ')}</strong>
            </p>
            {confirmation.gateway_payment_id && (
              <p>
                Razorpay Payment ID:{' '}
                <strong className="text-ed-primary font-mono">{confirmation.gateway_payment_id}</strong>
              </p>
            )}
            {confirmation.is_simulated && (
              <p className="text-ed-warning pt-1">
                Simulated / Test Payment recorded for academic demonstration.
              </p>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <EditorialButton variant="primary" onClick={() => navigate(`/account/orders/${confirmation.order_number}`)}>
              View Order & Receipt
            </EditorialButton>
            <EditorialButton variant="secondary" onClick={() => navigate('/shop')}>
              Continue Shopping
            </EditorialButton>
          </div>
        </div>
      </div>
    );
  }

  if (!authLoading && !user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20">
        <div className="rounded-[24px] bg-ed-surface border border-ed-border p-8 text-center space-y-4 shadow-ed">
          <Lock className="w-10 h-10 mx-auto text-ed-accent-light" />
          <h1 className="font-serif text-2xl text-ed-primary">Sign In to Complete Checkout</h1>
          <p className="text-sm text-ed-secondary">
            Your shopping bag is preserved. Sign in or create a customer account to verify your delivery address and track your order.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <EditorialButton variant="primary" onClick={() => navigate('/login?redirect=/checkout')}>
              Sign In
            </EditorialButton>
            <EditorialButton variant="secondary" onClick={() => navigate('/register?redirect=/checkout')}>
              Create Account
            </EditorialButton>
          </div>
        </div>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl text-ed-primary">Your Bag Is Empty</h1>
        <p className="text-sm text-ed-muted">Add garments to your bag before checking out.</p>
        <EditorialButton variant="primary" onClick={() => navigate('/shop')}>
          Browse Catalogue
        </EditorialButton>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 lg:py-12">
      <div className="border-b border-ed-border pb-6 mb-8">
        <h1 className="font-serif text-3xl sm:text-4xl text-ed-primary">Checkout</h1>
        <p className="text-sm text-ed-muted mt-1">Server-verified pricing, stock lock, and transparent payment options.</p>
      </div>

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-8">
          {/* Step 1: Delivery Address */}
          <section className="rounded-[24px] bg-ed-surface border border-ed-border p-6 space-y-4">
            <h2 className="font-serif text-xl text-ed-primary">1. Delivery Address</h2>

            {savedAddresses.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => {
                  const selected = selectedAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={`text-left p-4 rounded-2xl border transition-colors ${
                        selected
                          ? 'bg-ed-surface-raised border-ed-accent-light'
                          : 'bg-ed-canvas-soft border-ed-border hover:border-ed-border-strong'
                      }`}
                    >
                      <p className="text-sm font-medium text-ed-primary">{addr.full_name}</p>
                      <p className="text-xs text-ed-secondary mt-1">
                        {addr.address_line1}, {addr.city}, {addr.state} — {addr.postal_code}
                      </p>
                      <p className="text-xs text-ed-muted mt-1">{addr.phone}</p>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setSelectedAddressId('new')}
                  className={`text-left p-4 rounded-2xl border transition-colors ${
                    selectedAddressId === 'new'
                      ? 'bg-ed-surface-raised border-ed-accent-light'
                      : 'bg-ed-canvas-soft border-ed-border hover:border-ed-border-strong'
                  }`}
                >
                  <p className="text-sm font-medium text-ed-accent-light">+ Use a New Address</p>
                  <p className="text-xs text-ed-muted mt-1">Enter a different shipping destination</p>
                </button>
              </div>
            )}

            {selectedAddressId === 'new' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label htmlFor="chk-name" className="block text-xs text-ed-muted mb-1">Full Name *</label>
                  <input
                    id="chk-name"
                    required
                    value={addressForm.full_name}
                    onChange={(e) => setAddressForm({ ...addressForm, full_name: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
                  />
                </div>
                <div>
                  <label htmlFor="chk-phone" className="block text-xs text-ed-muted mb-1">Phone Number *</label>
                  <input
                    id="chk-phone"
                    required
                    type="tel"
                    value={addressForm.phone}
                    onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="chk-line1" className="block text-xs text-ed-muted mb-1">Address Line 1 *</label>
                  <input
                    id="chk-line1"
                    required
                    value={addressForm.address_line1}
                    onChange={(e) => setAddressForm({ ...addressForm, address_line1: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="chk-line2" className="block text-xs text-ed-muted mb-1">Address Line 2 (Optional)</label>
                  <input
                    id="chk-line2"
                    value={addressForm.address_line2}
                    onChange={(e) => setAddressForm({ ...addressForm, address_line2: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
                  />
                </div>
                <div>
                  <label htmlFor="chk-city" className="block text-xs text-ed-muted mb-1">City *</label>
                  <input
                    id="chk-city"
                    required
                    value={addressForm.city}
                    onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
                  />
                </div>
                <div>
                  <label htmlFor="chk-state" className="block text-xs text-ed-muted mb-1">State *</label>
                  <input
                    id="chk-state"
                    required
                    value={addressForm.state}
                    onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
                  />
                </div>
                <div>
                  <label htmlFor="chk-pin" className="block text-xs text-ed-muted mb-1">Postal Code *</label>
                  <input
                    id="chk-pin"
                    required
                    value={addressForm.postal_code}
                    onChange={(e) => setAddressForm({ ...addressForm, postal_code: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-xs text-ed-secondary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveAddressForLater}
                      onChange={(e) => setSaveAddressForLater(e.target.checked)}
                      className="accent-[#C99A58]"
                    />
                    Save to address book
                  </label>
                </div>
              </div>
            )}
          </section>

          {/* Step 2: Shipping Method */}
          <section className="rounded-[24px] bg-ed-surface border border-ed-border p-6 space-y-4">
            <h2 className="font-serif text-xl text-ed-primary">2. Delivery Method</h2>
            <div className="space-y-2.5">
              {shippingMethods.map((method) => {
                const selected = shippingMethodId === method.id;
                return (
                  <label
                    key={method.id}
                    className={`flex items-center justify-between gap-4 p-4 rounded-2xl border cursor-pointer transition-colors ${
                      selected
                        ? 'bg-ed-surface-raised border-ed-accent-light'
                        : 'bg-ed-canvas-soft border-ed-border hover:border-ed-border-strong'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="shipping_method"
                        checked={selected}
                        onChange={() => setShippingMethodId(method.id)}
                        className="mt-1 accent-[#C99A58]"
                      />
                      <div>
                        <p className="text-sm font-medium text-ed-primary">{method.name}</p>
                        <p className="text-xs text-ed-muted">
                          {method.description}
                          {method.estimated_days_min != null &&
                            ` (${method.estimated_days_min}–${method.estimated_days_max} days)`}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-ed-primary tabular-nums">
                      {Number(method.charge) === 0 ? 'Configured: ₹0.00' : formatINR(method.charge)}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Step 3: Payment Method */}
          <section className="rounded-[24px] bg-ed-surface border border-ed-border p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-serif text-xl text-ed-primary">3. Payment Method</h2>
              <span className="text-[11px] uppercase tracking-wider text-ed-muted">No card numbers stored</span>
            </div>

            {paymentMethod === 'razorpay' ? (
              <div className="p-3.5 rounded-xl bg-ed-surface-raised border border-ed-accent/40 flex items-start gap-2.5 text-xs text-ed-secondary">
                <ShieldCheck className="w-4 h-4 text-ed-accent-light shrink-0 mt-0.5" />
                <span>
                  {razorpayConfig.mode === 'test' ? (
                    <>
                      <strong>Razorpay Test Mode</strong> is active. Complete UPI, Card, NetBanking, or Wallet checkout via Razorpay&apos;s official popup with server-side HMAC-SHA256 verification (no real money is charged).
                    </>
                  ) : (
                    <>
                      <strong>Razorpay Secure Checkout</strong> is active. All online payments are verified server-side with HMAC-SHA256 signatures before order confirmation.
                    </>
                  )}
                </span>
              </div>
            ) : paymentMethod.startsWith('simulated_') ? (
              <div className="p-3.5 rounded-xl bg-ed-surface-raised border border-ed-border-strong/60 flex items-start gap-2.5 text-xs text-ed-secondary">
                <ShieldAlert className="w-4 h-4 text-ed-warning shrink-0 mt-0.5" />
                <span>
                  Selected option is a <strong>simulated test transaction</strong> for academic demonstration. Choose <strong>Razorpay</strong> above to pay through the integrated payment gateway.
                </span>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-ed-surface-raised border border-ed-border-strong/60 flex items-start gap-2.5 text-xs text-ed-secondary">
                <CreditCard className="w-4 h-4 text-ed-accent-light shrink-0 mt-0.5" />
                <span>
                  Pay with Cash or UPI when your order arrives, or choose <strong>Razorpay</strong> for instant verified checkout.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PAYMENT_OPTIONS.map((opt) => {
                const selected = paymentMethod === opt.id;
                const isRazorpayUnavailable =
                  opt.id === 'razorpay' && !razorpayConfig.loading && !razorpayConfig.razorpayConfigured;
                const badgeText =
                  opt.id === 'razorpay'
                    ? razorpayConfig.loading
                      ? 'CHECKING GATEWAY...'
                      : razorpayConfig.razorpayConfigured
                        ? razorpayConfig.mode === 'test'
                          ? 'RAZORPAY TEST MODE'
                          : 'SECURE GATEWAY'
                        : 'BACKEND OFFLINE'
                    : opt.badge;

                return (
                  <label
                    key={opt.id}
                    className={`flex items-start gap-3 p-3.5 rounded-2xl border transition-colors ${
                      isRazorpayUnavailable
                        ? 'opacity-60 cursor-not-allowed bg-ed-canvas-soft border-ed-border'
                        : 'cursor-pointer ' +
                          (selected
                            ? 'bg-ed-surface-raised border-ed-accent-light'
                            : 'bg-ed-canvas-soft border-ed-border hover:border-ed-border-strong')
                    } ${opt.gateway ? 'sm:col-span-2' : ''}`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      disabled={isRazorpayUnavailable}
                      checked={selected}
                      onChange={() => {
                        setPaymentTouched(true);
                        setPaymentMethod(opt.id);
                      }}
                      className="mt-1 accent-[#C99A58]"
                    />
                    <div className="flex-1">
                      <p className="text-xs sm:text-sm font-medium text-ed-primary">{opt.label}</p>
                      <span
                        className={`inline-block mt-1 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                          opt.gateway && razorpayConfig.razorpayConfigured
                            ? 'border-ed-accent/50 text-ed-accent-light bg-ed-accent/10'
                            : opt.simulated
                              ? 'border-ed-warning/40 text-ed-warning bg-ed-warning/10'
                              : 'border-ed-border text-ed-muted'
                        }`}
                      >
                        {badgeText}
                      </span>
                      {isRazorpayUnavailable && (
                        <div className="text-[11px] text-ed-muted mt-1 flex flex-wrap items-center gap-2">
                          <span>Start the Express backend server (`server/`) to use Razorpay Checkout.</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              checkRazorpayConfig();
                            }}
                            className="text-ed-accent-light underline hover:no-underline"
                          >
                            Retry connection
                          </button>
                        </div>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>

            <div>
              <label htmlFor="chk-notes" className="block text-xs text-ed-muted mb-1">Delivery Notes (Optional)</label>
              <input
                id="chk-notes"
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="Any delivery instructions..."
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
              />
            </div>
          </section>
        </div>

        {/* Order Summary Column */}
        <aside className="lg:col-span-5 rounded-[24px] bg-ed-surface border border-ed-border p-6 space-y-5 shadow-ed sticky top-24">
          <h2 className="font-serif text-2xl text-ed-primary">Order Summary</h2>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.variant_id} className="flex items-center gap-3 text-xs">
                <div className="w-12 h-14 rounded-lg bg-ed-canvas-soft overflow-hidden border border-ed-border shrink-0">
                  {item.product.imageUrl && <img src={item.product.imageUrl} alt="" className="w-full h-full object-cover" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-ed-primary font-medium truncate">{item.product.name}</p>
                  <p className="text-ed-muted">
                    {item.colour?.name} • {item.size?.code} × {item.quantity}
                  </p>
                </div>
                <span className="text-ed-primary font-medium tabular-nums">{formatINR(item.lineTotal)}</span>
              </div>
            ))}
          </div>

          {/* Coupon Field */}
          <div className="pt-3 border-t border-ed-border space-y-2">
            <label htmlFor="coupon-code" className="text-xs text-ed-muted flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-ed-accent-light" /> Promo / Coupon Code
            </label>
            <div className="flex gap-2">
              <input
                id="coupon-code"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Enter coupon code"
                className="flex-1 min-h-[44px] px-3 rounded-xl bg-ed-surface-raised border border-ed-border text-xs text-ed-primary uppercase"
              />
              <EditorialButton type="button" variant="secondary" size="sm" onClick={handleApplyCoupon}>
                Apply
              </EditorialButton>
            </div>
            {couponError && <p className="text-xs text-ed-error">{couponError}</p>}
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-ed-success">
                <span>Applied: {appliedCoupon}</span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon('');
                    setCouponInput('');
                  }}
                  className="underline text-ed-muted"
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          {/* Totals */}
          <div className="pt-3 border-t border-ed-border space-y-2.5 text-sm">
            <div className="flex justify-between text-ed-secondary">
              <span>Subtotal</span>
              <span className="tabular-nums text-ed-primary">{formatINR(quote?.subtotal ?? 0)}</span>
            </div>
            {Number(quote?.discount_amount) > 0 && (
              <div className="flex justify-between text-ed-success">
                <span>Coupon Discount</span>
                <span className="tabular-nums">-{formatINR(quote.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between text-ed-secondary">
              <span>Shipping</span>
              <span className="tabular-nums text-ed-primary">{formatINR(quote?.shipping_charge ?? 0)}</span>
            </div>
            {quote?.is_gst_enabled && Number(quote?.tax_amount) > 0 && (
              <div className="flex justify-between text-ed-muted text-xs">
                <span>GST ({quote.tax_inclusive_pricing ? 'Included' : 'Added'})</span>
                <span className="tabular-nums">{formatINR(quote.tax_amount)}</span>
              </div>
            )}
            <div className="flex justify-between items-baseline pt-3 border-t border-ed-border text-base font-semibold">
              <span className="text-ed-primary">Total Payable</span>
              <span className="text-xl text-ed-accent-light tabular-nums">
                {quoting ? 'Calculating...' : formatINR(quote?.total_amount ?? 0)}
              </span>
            </div>
          </div>

          <EditorialButton
            type="submit"
            variant="primary"
            size="lg"
            loading={placingOrder || verifyingPayment}
            className="w-full"
          >
            {verifyingPayment
              ? 'Verifying Payment...'
              : paymentMethod === 'razorpay'
                ? 'Pay with Razorpay'
                : 'Confirm & Place Order'}
          </EditorialButton>
        </aside>
      </form>
    </div>
  );
}
