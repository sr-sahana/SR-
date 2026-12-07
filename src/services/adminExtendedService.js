import { requireSupabase } from '../lib/supabaseClient';
import { execQuery, logActivity } from './crudHelper';

export const reviewsAdminService = {
  async listReviews() {
    const sb = requireSupabase();
    return execQuery(
      sb
        .from('reviews')
        .select('*, product:products(id, name, slug, base_sku), user:profiles(id, full_name, email)')
        .order('created_at', { ascending: false }),
      'Failed to load product reviews.'
    );
  },

  async moderateReview(reviewId, moderationStatus) {
    const sb = requireSupabase();
    const updated = await execQuery(
      sb
        .from('reviews')
        .update({ moderation_status: moderationStatus })
        .eq('id', reviewId)
        .select()
        .single(),
      'Failed to update review moderation status.'
    );
    await logActivity('moderate_review', 'review', reviewId, { moderation_status: moderationStatus });
    return updated;
  },

  async deleteReview(reviewId) {
    const sb = requireSupabase();
    await execQuery(sb.from('reviews').delete().eq('id', reviewId), 'Failed to delete review.');
    await logActivity('delete_review', 'review', reviewId, {});
  },
};

export const paymentsAdminService = {
  async listPaymentsAndSessions() {
    const sb = requireSupabase();
    const [payments, sessionsRes] = await Promise.all([
      execQuery(
        sb
          .from('payments')
          .select(
            '*, order:orders(id, order_number, order_status, total_amount, created_at, customer:profiles(full_name, email))'
          )
          .order('created_at', { ascending: false }),
        'Failed to load payment records.'
      ),
      sb
        .from('payment_sessions')
        .select('*, customer:profiles(full_name, email), order:orders(order_number)')
        .order('created_at', { ascending: false }),
    ]);

    return {
      payments: payments || [],
      sessions: sessionsRes.error ? [] : sessionsRes.data || [],
    };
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
};

export const supportAdminService = {
  async listReturnsAndTickets() {
    const sb = requireSupabase();
    const [returns, ticketsRes] = await Promise.all([
      execQuery(
        sb
          .from('return_requests')
          .select(
            '*, order:orders(id, order_number, order_status, total_amount), customer:profiles!return_requests_user_id_fkey(id, full_name, email, phone)'
          )
          .order('created_at', { ascending: false }),
        'Failed to load return requests.'
      ),
      sb
        .from('support_tickets')
        .select('*, order:orders(id, order_number), customer:profiles!support_tickets_customer_id_fkey(id, full_name, email, phone)')
        .order('created_at', { ascending: false }),
    ]);

    return {
      returns: returns || [],
      tickets: ticketsRes.error ? [] : ticketsRes.data || [],
      ticketsAvailable: !ticketsRes.error,
    };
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

  async updateSupportTicket(ticketId, payload) {
    const sb = requireSupabase();
    const updated = await execQuery(
      sb.from('support_tickets').update(payload).eq('id', ticketId).select().single(),
      'Failed to update support ticket.'
    );
    await logActivity('update_support_ticket', 'support_ticket', ticketId, payload);
    return updated;
  },
};

export const reportsAdminService = {
  async getReportsData({ fromDate = '', toDate = '' } = {}) {
    const sb = requireSupabase();
    const [orders, products] = await Promise.all([
      execQuery(
        sb
          .from('orders')
          .select('*, items:order_items(*), payments:payments(*)')
          .order('created_at', { ascending: false }),
        'Failed to load orders for reports.'
      ),
      execQuery(
        sb
          .from('products')
          .select(
            'id, name, base_sku, department, status, selling_price, category:categories(name), variants:product_variants(stock_quantity)'
          ),
        'Failed to load products for reports.'
      ),
    ]);

    const filteredOrders = (orders || []).filter((o) => {
      const dateStr = o.created_at ? o.created_at.slice(0, 10) : '';
      if (fromDate && dateStr < fromDate) return false;
      if (toDate && dateStr > toDate) return false;
      return true;
    });

    let verifiedPaidRevenue = 0;
    let verifiedPaidOrdersCount = 0;
    let codPendingTotal = 0;
    let simulatedTotal = 0;
    let refundedTotal = 0;
    let totalDiscounts = 0;
    let totalShipping = 0;
    let totalTax = 0;
    let totalUnitsSold = 0;

    const statusCounts = {};
    const methodTotals = {};
    const dailyMap = new Map();
    const productStatsMap = new Map();
    const categoryStatsMap = new Map();

    const productLookup = new Map((products || []).map((p) => [p.id, p]));

    for (const o of filteredOrders) {
      statusCounts[o.order_status] = (statusCounts[o.order_status] || 0) + 1;
      const isActiveOrder = o.order_status !== 'cancelled' && o.order_status !== 'returned';
      const primaryPayment = (o.payments || [])[0];
      const orderAmount = Number(o.total_amount || 0);

      if (primaryPayment) {
        const methodKey = primaryPayment.is_simulated ? 'simulated' : primaryPayment.payment_method;
        if (!methodTotals[methodKey]) {
          methodTotals[methodKey] = { count: 0, amount: 0 };
        }
        methodTotals[methodKey].count += 1;
        methodTotals[methodKey].amount += orderAmount;

        if (primaryPayment.status === 'refunded') {
          refundedTotal += orderAmount;
        } else if (
          isActiveOrder &&
          !primaryPayment.is_simulated &&
          (primaryPayment.status === 'paid' || primaryPayment.status === 'cod_collected')
        ) {
          verifiedPaidRevenue += orderAmount;
          verifiedPaidOrdersCount += 1;
        } else if (isActiveOrder && primaryPayment.status === 'cod_pending') {
          codPendingTotal += orderAmount;
        } else if (isActiveOrder && primaryPayment.is_simulated) {
          simulatedTotal += orderAmount;
        }
      }

      if (isActiveOrder) {
        totalDiscounts += Number(o.discount_amount || 0);
        totalShipping += Number(o.shipping_charge || 0);
        totalTax += Number(o.tax_amount || 0);

        const dateKey = o.created_at ? o.created_at.slice(0, 10) : 'Unknown';
        const dayEntry = dailyMap.get(dateKey) || { date: dateKey, orders: 0, verifiedRevenue: 0, grossValue: 0 };
        dayEntry.orders += 1;
        dayEntry.grossValue += orderAmount;
        if (
          primaryPayment &&
          !primaryPayment.is_simulated &&
          (primaryPayment.status === 'paid' || primaryPayment.status === 'cod_collected')
        ) {
          dayEntry.verifiedRevenue += orderAmount;
        }
        dailyMap.set(dateKey, dayEntry);

        for (const item of o.items || []) {
          const qty = Number(item.quantity || 0);
          const lineTotal = Number(item.line_total || 0);
          totalUnitsSold += qty;

          const prodKey = item.product_id || item.product_name;
          const prodMeta = item.product_id ? productLookup.get(item.product_id) : null;
          const remainingStock = prodMeta
            ? (prodMeta.variants || []).reduce((s, v) => s + Number(v.stock_quantity || 0), 0)
            : null;
          const catName = prodMeta?.category?.name || 'Uncategorized';

          const prevProd = productStatsMap.get(prodKey) || {
            name: item.product_name,
            category: catName,
            unitsSold: 0,
            revenue: 0,
            remainingStock,
          };
          prevProd.unitsSold += qty;
          prevProd.revenue += lineTotal;
          productStatsMap.set(prodKey, prevProd);

          const prevCat = categoryStatsMap.get(catName) || { category: catName, unitsSold: 0, revenue: 0 };
          prevCat.unitsSold += qty;
          prevCat.revenue += lineTotal;
          categoryStatsMap.set(catName, prevCat);
        }
      }
    }

    return {
      summary: {
        totalOrders: filteredOrders.length,
        verifiedPaidOrdersCount,
        verifiedPaidRevenue,
        codPendingTotal,
        simulatedTotal,
        refundedTotal,
        totalDiscounts,
        totalShipping,
        totalTax,
        totalUnitsSold,
        avgOrderValue: verifiedPaidOrdersCount > 0 ? verifiedPaidRevenue / verifiedPaidOrdersCount : 0,
      },
      statusCounts,
      methodTotals,
      dailyTrend: Array.from(dailyMap.values()).sort((a, b) => b.date.localeCompare(a.date)),
      productPerformance: Array.from(productStatsMap.values()).sort((a, b) => b.revenue - a.revenue),
      categoryPerformance: Array.from(categoryStatsMap.values()).sort((a, b) => b.revenue - a.revenue),
    };
  },
};
