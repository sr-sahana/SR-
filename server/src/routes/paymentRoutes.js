import { Router } from 'express';
import { env } from '../config/env.js';
import {
  captureRazorpayPayment,
  createRazorpayOrder,
  fetchRazorpayOrder,
  fetchRazorpayPayment,
  getRazorpayConfig,
  verifyCheckoutSignature,
  verifyWebhookSignature,
} from '../lib/razorpayClient.js';
import { supabaseAdmin } from '../lib/supabaseAdmin.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

function validateCheckoutPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    return { error: 'Checkout payload is required.' };
  }

  const { items, shippingAddress, billingAddress, shippingMethodId, couponCode, customerNotes } = payload;

  if (!Array.isArray(items) || items.length === 0) {
    return { error: 'Your shopping bag is empty.' };
  }

  const normalizedItems = items.map((item) => ({
    variant_id: item?.variant_id,
    quantity: Number(item?.quantity || 0),
  }));

  if (normalizedItems.some((i) => !i.variant_id || !Number.isInteger(i.quantity) || i.quantity <= 0)) {
    return { error: 'One or more bag items have invalid quantities.' };
  }

  if (
    !shippingAddress ||
    !String(shippingAddress.full_name || '').trim() ||
    !String(shippingAddress.phone || '').trim() ||
    !String(shippingAddress.address_line1 || '').trim() ||
    !String(shippingAddress.city || '').trim() ||
    !String(shippingAddress.state || '').trim() ||
    !String(shippingAddress.postal_code || '').trim()
  ) {
    return { error: 'Please complete all required delivery address fields.' };
  }

  const cleanAddress = {
    full_name: String(shippingAddress.full_name).trim(),
    phone: String(shippingAddress.phone).trim(),
    address_line1: String(shippingAddress.address_line1).trim(),
    address_line2: String(shippingAddress.address_line2 || '').trim(),
    city: String(shippingAddress.city).trim(),
    state: String(shippingAddress.state).trim(),
    postal_code: String(shippingAddress.postal_code).trim(),
    country: String(shippingAddress.country || 'India').trim() || 'India',
  };

  return {
    data: {
      items: normalizedItems,
      shippingAddress: cleanAddress,
      billingAddress: billingAddress && typeof billingAddress === 'object' ? billingAddress : cleanAddress,
      shippingMethodId: shippingMethodId || null,
      couponCode: couponCode ? String(couponCode).trim() : null,
      customerNotes: customerNotes ? String(customerNotes).trim() : null,
    },
  };
}

function sanitizeGatewayMetadata(rzpPayment) {
  if (!rzpPayment || typeof rzpPayment !== 'object') return {};
  return {
    method: rzpPayment.method || null,
    bank: rzpPayment.bank || null,
    wallet: rzpPayment.wallet || null,
    vpa: rzpPayment.vpa || null,
    card_network: rzpPayment.card?.network || null,
    card_last4: rzpPayment.card?.last4 || null,
    fee: rzpPayment.fee ?? null,
    tax: rzpPayment.tax ?? null,
  };
}

async function findExistingPaidOrder(dbClient, { razorpayOrderId, razorpayPaymentId }) {
  const filters = [];
  if (razorpayPaymentId) filters.push(`gateway_payment_id.eq.${razorpayPaymentId}`);
  if (razorpayOrderId) filters.push(`gateway_order_id.eq.${razorpayOrderId}`);
  if (!filters.length) return null;

  const { data } = await dbClient
    .from('payments')
    .select('id, status, is_simulated, gateway_order_id, gateway_payment_id, order:orders(id, order_number, total_amount, order_status, user_id)')
    .or(filters.join(','))
    .eq('status', 'paid')
    .limit(1)
    .maybeSingle();

  return data || null;
}

/** Public checkout configuration (exposes only public keyId, never secrets). */
router.get('/config', (_req, res) => {
  const configured = env.integrations.razorpayConfigured;
  return res.json({
    razorpayConfigured: configured,
    keyId: configured ? env.razorpay.keyId : null,
    mode: configured ? (env.razorpay.keyId.startsWith('rzp_test_') ? 'test' : 'live') : null,
    currency: 'INR',
  });
});

/** Creates an authoritative Razorpay order computed strictly from PostgreSQL catalog/coupon/shipping/tax rules. */
router.post('/create-order', requireAuth, async (req, res, next) => {
  try {
    const { keyId, mode } = getRazorpayConfig();
    const parsed = validateCheckoutPayload(req.body);
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }

    const checkoutPayload = parsed.data;
    const dbClient = supabaseAdmin || req.auth.supabaseUserClient;
    if (!dbClient) {
      return res.status(503).json({
        error: 'Supabase client is not configured on the backend server.',
      });
    }

    const { data: quote, error: quoteError } = await dbClient.rpc('preview_checkout_quote', {
      p_items: checkoutPayload.items,
      p_shipping_method_id: checkoutPayload.shippingMethodId,
      p_coupon_code: checkoutPayload.couponCode,
      p_destination_state: checkoutPayload.shippingAddress.state,
    });

    if (quoteError || !quote) {
      return res.status(400).json({
        error: quoteError?.message || 'Unable to compute authoritative checkout quote.',
      });
    }

    const amountPaise = Math.round(Number(quote.total_amount || 0) * 100);
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      return res.status(400).json({
        error: 'Order total must be at least INR 1.00 for Razorpay online payment.',
      });
    }

    const receipt = `SR-${Date.now()}-${req.auth.user.id.slice(0, 6).toUpperCase()}`;
    const rzpOrder = await createRazorpayOrder({
      amountPaise,
      currency: 'INR',
      receipt,
      notes: {
        user_id: req.auth.user.id,
        customer_email: req.auth.profile?.email || req.auth.user.email || '',
        shipping_method_id: checkoutPayload.shippingMethodId || '',
        coupon_code: checkoutPayload.couponCode || '',
      },
    });

    if (supabaseAdmin) {
      const { error: sessionError } = await supabaseAdmin.from('payment_sessions').insert({
        user_id: req.auth.user.id,
        gateway: 'razorpay',
        gateway_order_id: rzpOrder.id,
        amount_paise: rzpOrder.amount,
        amount_inr: Number(quote.total_amount),
        currency: rzpOrder.currency || 'INR',
        receipt: rzpOrder.receipt || receipt,
        checkout_payload: checkoutPayload,
        status: 'created',
      });
      if (sessionError) {
        console.warn('Unable to persist payment_session row:', sessionError.message);
      }
    }

    return res.status(201).json({
      keyId,
      mode,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency || 'INR',
      receipt: rzpOrder.receipt || receipt,
      quote,
      prefill: {
        name: checkoutPayload.shippingAddress.full_name || req.auth.profile?.full_name || '',
        email: req.auth.profile?.email || req.auth.user.email || '',
        contact: checkoutPayload.shippingAddress.phone || req.auth.profile?.phone || '',
      },
    });
  } catch (err) {
    return next(err);
  }
});

/** Verifies Razorpay HMAC-SHA256 signature & payment capture status, then atomically places the order. */
router.post('/verify', requireAuth, async (req, res, next) => {
  try {
    getRazorpayConfig();

    if (!supabaseAdmin) {
      return res.status(503).json({
        error:
          'SUPABASE_SERVICE_ROLE_KEY is not configured on the backend server. Configure it in server/.env to record verified Razorpay payments.',
      });
    }

    const {
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
      checkoutPayload: rawCheckoutPayload,
    } = req.body || {};

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({
        error: 'razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.',
      });
    }

    const signatureValid = verifyCheckoutSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });
    if (!signatureValid) {
      return res.status(400).json({
        error: 'Invalid Razorpay payment signature. Payment verification failed.',
      });
    }

    // Idempotency: return already-recorded order if verify is retried
    const existing = await findExistingPaidOrder(supabaseAdmin, {
      razorpayOrderId,
      razorpayPaymentId,
    });
    if (existing?.order) {
      if (existing.order.user_id !== req.auth.user.id) {
        return res.status(403).json({ error: 'This payment belongs to a different customer account.' });
      }
      return res.json({
        order_id: existing.order.id,
        order_number: existing.order.order_number,
        total_amount: existing.order.total_amount,
        order_status: existing.order.order_status,
        payment_status: existing.status,
        is_simulated: existing.is_simulated,
        gateway_order_id: existing.gateway_order_id,
        gateway_payment_id: existing.gateway_payment_id,
        already_processed: true,
      });
    }

    // Cross-check payment & order directly with Razorpay REST API
    const [rzpOrder, initialPayment] = await Promise.all([
      fetchRazorpayOrder(razorpayOrderId),
      fetchRazorpayPayment(razorpayPaymentId),
    ]);

    if (rzpOrder.notes?.user_id && rzpOrder.notes.user_id !== req.auth.user.id) {
      return res.status(403).json({ error: 'Razorpay order does not belong to the signed-in user.' });
    }

    if (initialPayment.order_id !== razorpayOrderId) {
      return res.status(400).json({ error: 'Razorpay payment does not match the order ID.' });
    }

    if (initialPayment.currency !== 'INR') {
      return res.status(400).json({ error: 'Unsupported payment currency.' });
    }

    let rzpPayment = initialPayment;
    if (rzpPayment.status === 'authorized') {
      rzpPayment = await captureRazorpayPayment(
        razorpayPaymentId,
        Number(rzpOrder.amount),
        rzpOrder.currency || 'INR'
      );
    }

    if (rzpPayment.status !== 'captured') {
      return res.status(400).json({
        error: `Razorpay payment is in '${rzpPayment.status}' state and has not been captured.`,
      });
    }

    if (Number(rzpPayment.amount) !== Number(rzpOrder.amount)) {
      return res.status(400).json({ error: 'Paid amount does not match the Razorpay order amount.' });
    }

    // Prefer the server-stored checkout payload from payment_sessions when available
    let storedPayload = null;
    const { data: sessionRow } = await supabaseAdmin
      .from('payment_sessions')
      .select('id, user_id, checkout_payload')
      .eq('gateway_order_id', razorpayOrderId)
      .maybeSingle();

    if (sessionRow) {
      if (sessionRow.user_id !== req.auth.user.id) {
        return res.status(403).json({ error: 'Payment session does not belong to the signed-in user.' });
      }
      storedPayload = sessionRow.checkout_payload;
    }

    const parsed = validateCheckoutPayload(storedPayload || rawCheckoutPayload);
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }
    const checkoutPayload = parsed.data;

    const { data: placedOrder, error: placeError } = await supabaseAdmin.rpc('place_razorpay_order', {
      p_user_id: req.auth.user.id,
      p_items: checkoutPayload.items,
      p_shipping_address: checkoutPayload.shippingAddress,
      p_billing_address: checkoutPayload.billingAddress,
      p_shipping_method_id: checkoutPayload.shippingMethodId,
      p_coupon_code: checkoutPayload.couponCode,
      p_customer_notes: checkoutPayload.customerNotes,
      p_gateway_order_id: razorpayOrderId,
      p_gateway_payment_id: razorpayPaymentId,
      p_gateway_signature: razorpaySignature,
      p_paid_amount_paise: Number(rzpPayment.amount),
      p_gateway_method: rzpPayment.method || null,
      p_gateway_metadata: sanitizeGatewayMetadata(rzpPayment),
    });

    if (placeError) {
      const status = placeError.message?.includes('Could not find the function') ? 503 : 400;
      return res.status(status).json({ error: placeError.message });
    }

    return res.json(placedOrder);
  } catch (err) {
    return next(err);
  }
});

/** Records a failed Razorpay checkout attempt on the payment_session for auditability. */
router.post('/mark-failed', requireAuth, async (req, res, next) => {
  try {
    const { razorpay_order_id: razorpayOrderId, razorpay_payment_id: razorpayPaymentId, reason } =
      req.body || {};

    if (!razorpayOrderId) {
      return res.status(400).json({ error: 'razorpay_order_id is required.' });
    }

    if (supabaseAdmin) {
      await supabaseAdmin
        .from('payment_sessions')
        .update({
          status: 'failed',
          gateway_payment_id: razorpayPaymentId || null,
          error_reason: reason ? String(reason).slice(0, 500) : 'Payment failed in Razorpay Checkout',
          updated_at: new Date().toISOString(),
        })
        .eq('gateway_order_id', razorpayOrderId)
        .eq('user_id', req.auth.user.id)
        .eq('status', 'created');
    }

    return res.json({ recorded: true });
  } catch (err) {
    return next(err);
  }
});

/** Signed Razorpay Webhook endpoint (verifies X-Razorpay-Signature against raw JSON payload). */
router.post('/webhook', async (req, res, next) => {
  try {
    if (!env.razorpay.webhookSecret) {
      return res.status(503).json({
        error: 'RAZORPAY_WEBHOOK_SECRET is not configured on the backend server.',
      });
    }

    const signature = req.headers['x-razorpay-signature'];
    if (!verifyWebhookSignature({ rawBody: req.rawBody, signature })) {
      return res.status(400).json({ error: 'Invalid Razorpay webhook signature.' });
    }

    if (!supabaseAdmin) {
      return res.status(503).json({ error: 'SUPABASE_SERVICE_ROLE_KEY is not configured.' });
    }

    const event = req.body?.event;
    const paymentEntity = req.body?.payload?.payment?.entity;
    const refundEntity = req.body?.payload?.refund?.entity;

    if ((event === 'payment.captured' || event === 'order.paid') && paymentEntity) {
      const razorpayOrderId = paymentEntity.order_id;
      const razorpayPaymentId = paymentEntity.id;

      const existing = await findExistingPaidOrder(supabaseAdmin, {
        razorpayOrderId,
        razorpayPaymentId,
      });

      if (!existing && razorpayOrderId) {
        const { data: sessionRow } = await supabaseAdmin
          .from('payment_sessions')
          .select('user_id, checkout_payload')
          .eq('gateway_order_id', razorpayOrderId)
          .maybeSingle();

        if (sessionRow?.checkout_payload) {
          const parsed = validateCheckoutPayload(sessionRow.checkout_payload);
          if (!parsed.error) {
            await supabaseAdmin.rpc('place_razorpay_order', {
              p_user_id: sessionRow.user_id,
              p_items: parsed.data.items,
              p_shipping_address: parsed.data.shippingAddress,
              p_billing_address: parsed.data.billingAddress,
              p_shipping_method_id: parsed.data.shippingMethodId,
              p_coupon_code: parsed.data.couponCode,
              p_customer_notes: parsed.data.customerNotes,
              p_gateway_order_id: razorpayOrderId,
              p_gateway_payment_id: razorpayPaymentId,
              p_gateway_signature: null,
              p_paid_amount_paise: Number(paymentEntity.amount),
              p_gateway_method: paymentEntity.method || null,
              p_gateway_metadata: sanitizeGatewayMetadata(paymentEntity),
            });
          }
        }
      }
    } else if (event === 'payment.failed' && paymentEntity?.order_id) {
      await supabaseAdmin
        .from('payment_sessions')
        .update({
          status: 'failed',
          gateway_payment_id: paymentEntity.id || null,
          error_reason: paymentEntity.error_description || paymentEntity.error_reason || 'Webhook payment.failed',
          updated_at: new Date().toISOString(),
        })
        .eq('gateway_order_id', paymentEntity.order_id)
        .eq('status', 'created');
    } else if (event === 'refund.processed' && refundEntity?.payment_id) {
      const { data: payRow } = await supabaseAdmin
        .from('payments')
        .select('id, amount')
        .eq('gateway_payment_id', refundEntity.payment_id)
        .maybeSingle();

      if (payRow && Number(refundEntity.amount || 0) >= Math.round(Number(payRow.amount) * 100)) {
        await supabaseAdmin
          .from('payments')
          .update({ status: 'refunded' })
          .eq('id', payRow.id);
      }
    }

    return res.json({ received: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
