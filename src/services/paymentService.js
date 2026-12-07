import { requireSupabase } from '../lib/supabaseClient';

function getApiBaseUrl() {
  const configured =
    import.meta.env.VITE_API_BASE_URL?.trim() ||
    import.meta.env.VITE_BACKEND_API_URL?.trim() ||
    (import.meta.env.DEV ? 'http://localhost:5000' : '');

  return configured.replace(/\/$/, '');
}

async function getAccessToken() {
  const sb = requireSupabase();
  const { data } = await sb.auth.getSession();
  const token = data?.session?.access_token;
  if (!token) {
    throw new Error('Please sign in again to continue with online payment.');
  }
  return token;
}

async function apiRequest(path, { method = 'GET', body, auth = false } = {}) {
  const apiBase = getApiBaseUrl();
  if (!apiBase) {
    throw new Error('Backend API URL (VITE_API_BASE_URL) is not configured.');
  }

  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = await getAccessToken();
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await window.fetch(`${apiBase}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error(
      'Unable to reach the SR Clothing payment server. Please ensure the backend API is running.'
    );
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || 'Payment server request failed.');
  }
  return data;
}

export const paymentService = {
  async getPaymentConfig() {
    return apiRequest('/api/payments/config');
  },

  async createRazorpayOrder(payload) {
    return apiRequest('/api/payments/create-order', {
      method: 'POST',
      body: payload,
      auth: true,
    });
  },

  async verifyRazorpayPayment(payload) {
    return apiRequest('/api/payments/verify', {
      method: 'POST',
      body: payload,
      auth: true,
    });
  },

  async reportRazorpayFailure(payload) {
    return apiRequest('/api/payments/mark-failed', {
      method: 'POST',
      body: payload,
      auth: true,
    });
  },
};
