import crypto from 'node:crypto';
import { env } from '../config/env.js';

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';

export function getRazorpayConfig() {
  const { keyId, keySecret } = env.razorpay;
  if (!keyId || !keySecret) {
    const err = new Error('Razorpay credentials are not configured on the backend server.');
    err.status = 503;
    throw err;
  }
  return {
    keyId,
    keySecret,
    mode: keyId.startsWith('rzp_test_') ? 'test' : 'live',
  };
}

async function razorpayRequest(path, { method = 'GET', body } = {}) {
  const { keyId, keySecret } = getRazorpayConfig();
  const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;

  const response = await fetch(`${RAZORPAY_API_BASE}${path}`, {
    method,
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/json',
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(
      data?.error?.description || data?.error?.reason || 'Razorpay API request failed.'
    );
    err.status = response.status >= 400 && response.status < 500 ? 400 : 502;
    throw err;
  }

  return data;
}

export async function createRazorpayOrder({ amountPaise, currency = 'INR', receipt, notes = {} }) {
  return razorpayRequest('/orders', {
    method: 'POST',
    body: {
      amount: Math.round(Number(amountPaise)),
      currency,
      receipt: String(receipt).slice(0, 40),
      payment_capture: 1,
      notes,
    },
  });
}

export async function fetchRazorpayOrder(orderId) {
  return razorpayRequest(`/orders/${encodeURIComponent(orderId)}`);
}

export async function fetchRazorpayPayment(paymentId) {
  return razorpayRequest(`/payments/${encodeURIComponent(paymentId)}`);
}

export async function captureRazorpayPayment(paymentId, amountPaise, currency = 'INR') {
  return razorpayRequest(`/payments/${encodeURIComponent(paymentId)}/capture`, {
    method: 'POST',
    body: {
      amount: Math.round(Number(amountPaise)),
      currency,
    },
  });
}

function timingSafeHexEquals(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a.trim().toLowerCase(), 'utf8');
  const bufB = Buffer.from(b.trim().toLowerCase(), 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyCheckoutSignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const { keySecret } = getRazorpayConfig();
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) return false;
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
  return timingSafeHexEquals(expected, razorpaySignature);
}

export function verifyWebhookSignature({ rawBody, signature }) {
  const webhookSecret = env.razorpay.webhookSecret;
  if (!webhookSecret || !rawBody || !signature) return false;
  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');
  return timingSafeHexEquals(expected, signature);
}
