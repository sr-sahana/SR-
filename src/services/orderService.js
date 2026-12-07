import { requireSupabase } from '../lib/supabaseClient';
import { execQuery, logActivity } from './crudHelper';

export const orderService = {
  async listOrders() {
    const sb = requireSupabase();
    return execQuery(
      sb
        .from('orders')
        .select(`
          *,
          customer:profiles(id, full_name, email, phone),
          items:order_items(*),
          payments:payments(*),
          returns:return_requests(*)
        `)
        .order('created_at', { ascending: false }),
      'Failed to load orders.'
    );
  },

  async updateOrder(id, payload) {
    const sb = requireSupabase();
    const updated = await execQuery(
      sb.from('orders').update(payload).eq('id', id).select().single(),
      'Failed to update order.'
    );
    await logActivity('update_order', 'order', id, payload);
    return updated;
  },

  async cancelOrder(orderId, restock = true, reason = 'Cancelled by administrator') {
    const sb = requireSupabase();
    return execQuery(
      sb.rpc('admin_cancel_order', {
        p_order_id: orderId,
        p_restock: Boolean(restock),
        p_reason: reason,
      }),
      'Failed to cancel order.'
    );
  },

  async updatePaymentStatus(paymentId, status) {
    const sb = requireSupabase();
    const payload = {
      status,
      ...(status === 'paid' || status === 'cod_collected' ? { paid_at: new Date().toISOString() } : {}),
    };
    const updated = await execQuery(
      sb.from('payments').update(payload).eq('id', paymentId).select().single(),
      'Failed to update payment status.'
    );
    await logActivity('update_payment_status', 'payment', paymentId, { status });
    return updated;
  },

  async updateReturnRequest(returnId, payload) {
    const sb = requireSupabase();
    const updated = await execQuery(
      sb.from('return_requests').update(payload).eq('id', returnId).select().single(),
      'Failed to update return request.'
    );
    await logActivity('update_return_request', 'return_request', returnId, payload);
    return updated;
  },
};
