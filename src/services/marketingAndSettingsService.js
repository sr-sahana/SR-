import { requireSupabase } from '../lib/supabaseClient';
import { createTableCrud, execQuery, logActivity } from './crudHelper';

export const couponsService = createTableCrud('coupons', { column: 'created_at', ascending: false });
export const shippingMethodsService = createTableCrud('shipping_methods', { column: 'name', ascending: true });
export const siteContentService = createTableCrud('site_content', { column: 'display_order', ascending: true });

export const settingsService = {
  async getTaxSettings() {
    const sb = requireSupabase();
    return execQuery(sb.from('tax_settings').select('*').limit(1).maybeSingle(), 'Failed to load tax settings.');
  },

  async saveTaxSettings(id, payload) {
    const sb = requireSupabase();
    const res = id
      ? await execQuery(sb.from('tax_settings').update(payload).eq('id', id).select().single(), 'Failed to save tax settings.')
      : await execQuery(sb.from('tax_settings').insert(payload).select().single(), 'Failed to create tax settings.');
    await logActivity('update_tax_settings', 'tax_settings', res.id, payload);
    return res;
  },

  async getBusinessSettings() {
    const sb = requireSupabase();
    const rows = await execQuery(sb.from('business_settings').select('*'), 'Failed to load business settings.');
    const map = {};
    const visibility = {};
    for (const row of rows || []) {
      map[row.key] = row.value;
      visibility[row.key] = Boolean(row.is_public);
    }
    map._visibility = visibility;
    return map;
  },

  async saveBusinessSetting(key, value, isPublic = true) {
    const sb = requireSupabase();
    const res = await execQuery(
      sb.from('business_settings').upsert({ key, value, is_public: isPublic }, { onConflict: 'key' }).select().single(),
      `Failed to save ${key}.`
    );
    await logActivity('update_business_setting', 'business_settings', key, { ...value, is_public: isPublic });
    return res;
  },
};

export const notificationService = {
  async listNotifications(limit = 50) {
    const sb = requireSupabase();
    return execQuery(
      sb.from('admin_notifications').select('*').order('created_at', { ascending: false }).limit(limit),
      'Failed to load notifications.'
    );
  },

  async markAsRead(id) {
    const sb = requireSupabase();
    return execQuery(
      sb.from('admin_notifications').update({ is_read: true }).eq('id', id).select().single(),
      'Failed to mark notification as read.'
    );
  },

  async markAllRead() {
    const sb = requireSupabase();
    return execQuery(
      sb.from('admin_notifications').update({ is_read: true }).eq('is_read', false),
      'Failed to mark notifications as read.'
    );
  },

  async listActivityLogs(limit = 100) {
    const sb = requireSupabase();
    return execQuery(
      sb.from('staff_activity_logs').select('*').order('created_at', { ascending: false }).limit(limit),
      'Failed to load activity logs.'
    );
  },
};

export const dashboardService = {
  async getDashboardOverview() {
    const sb = requireSupabase();
    const [
      productsRes,
      categoriesRes,
      brandsRes,
      variantsRes,
      rolesRes,
      ordersRes,
      returnsRes,
      reviewsRes,
      notificationsRes,
      logsRes,
    ] = await Promise.all([
      execQuery(sb.from('products').select('id, status'), 'Failed to load product stats.'),
      execQuery(sb.from('categories').select('id, is_active'), 'Failed to load category stats.'),
      execQuery(sb.from('brand_lines').select('id, is_active'), 'Failed to load brand stats.'),
      execQuery(
        sb
          .from('product_variants')
          .select('id, sku, stock_quantity, low_stock_threshold, is_active, product:products(name), size:sizes(code), colour:colours(name)'),
        'Failed to load variant stats.'
      ),
      execQuery(sb.from('user_roles').select('role, created_at'), 'Failed to load customer stats.'),
      execQuery(
        sb
          .from('orders')
          .select('id, user_id, order_number, total_amount, order_status, created_at, customer:profiles(id, full_name, email), payments(status, payment_method, is_simulated, amount)')
          .order('created_at', { ascending: false }),
        'Failed to load order stats.'
      ),
      execQuery(sb.from('return_requests').select('id, status'), 'Failed to load return stats.'),
      execQuery(sb.from('reviews').select('id, moderation_status'), 'Failed to load review stats.'),
      execQuery(
        sb.from('admin_notifications').select('*').order('created_at', { ascending: false }).limit(8),
        'Failed to load notifications.'
      ),
      execQuery(
        sb.from('staff_activity_logs').select('*').order('created_at', { ascending: false }).limit(8),
        'Failed to load activity logs.'
      ),
    ]);

    const products = productsRes || [];
    const brands = brandsRes || [];
    const variants = variantsRes || [];
    const orders = ordersRes || [];
    const returns = returnsRes || [];
    const reviews = reviewsRes || [];

    const activeVariants = variants.filter((v) => v.is_active);
    const outOfStockVariants = activeVariants.filter((v) => Number(v.stock_quantity) === 0);
    const lowStockVariants = activeVariants.filter(
      (v) => Number(v.stock_quantity) > 0 && Number(v.stock_quantity) <= Number(v.low_stock_threshold)
    );
    const healthyVariantsCount = activeVariants.length - outOfStockVariants.length - lowStockVariants.length;

    const customerRoles = (rolesRes || []).filter((r) => r.role === 'customer');
    const totalCustomers = customerRoles.length;
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const newCustomersWeek = customerRoles.filter(
      (r) => r.created_at && new Date(r.created_at).getTime() >= sevenDaysAgo
    ).length;

    // Verified received revenue rule (§8): count ONLY non-cancelled, non-returned orders
    // with verified non-simulated paid or cod_collected payments.
    const verifiedPaidOrders = orders.filter(
      (o) =>
        o.order_status !== 'cancelled' &&
        o.order_status !== 'returned' &&
        (o.payments || []).some((p) => !p.is_simulated && (p.status === 'paid' || p.status === 'cod_collected'))
    );
    const totalRevenue = verifiedPaidOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
    const averageOrderValue = verifiedPaidOrders.length > 0 ? totalRevenue / verifiedPaidOrders.length : 0;

    const refundsTotal = orders.reduce((sum, o) => {
      const refundedPayments = (o.payments || []).filter((p) => !p.is_simulated && p.status === 'refunded');
      return sum + refundedPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
    }, 0);

    const activeReturnRequests = returns.filter((r) =>
      ['requested', 'under_review', 'approved'].includes(r.status)
    ).length;

    const simulatedOrdersCount = orders.filter((o) =>
      (o.payments || []).some((p) => p.is_simulated)
    ).length;

    const pendingOrders = orders.filter((o) =>
      ['pending', 'confirmed', 'processing', 'packed'].includes(o.order_status)
    ).length;
    const completedOrders = orders.filter((o) => o.order_status === 'delivered').length;

    const orderStatusDistribution = {};
    for (const o of orders) {
      orderStatusDistribution[o.order_status] = (orderStatusDistribution[o.order_status] || 0) + 1;
    }

    // Customer repeat buyer count & Top Customers by verified order spend
    const customerStatsMap = new Map();
    for (const o of orders) {
      if (o.order_status === 'cancelled' || o.order_status === 'returned') continue;
      const key = o.user_id || o.customer?.id || o.customer?.email || `order-${o.id}`;
      const existing = customerStatsMap.get(key) || {
        id: key,
        name: o.customer?.full_name || o.customer?.email || 'Guest Customer',
        ordersCount: 0,
        totalSpend: 0,
      };
      existing.ordersCount += 1;
      const isPaid = (o.payments || []).some(
        (p) => !p.is_simulated && (p.status === 'paid' || p.status === 'cod_collected')
      );
      if (isPaid) {
        existing.totalSpend += Number(o.total_amount || 0);
      }
      customerStatsMap.set(key, existing);
    }
    const customerAggregates = Array.from(customerStatsMap.values());
    const repeatBuyersCount = customerAggregates.filter((c) => c.ordersCount >= 2).length;
    const topCustomers = customerAggregates
      .filter((c) => c.totalSpend > 0 || c.ordersCount > 0)
      .sort((a, b) => b.totalSpend - a.totalSpend || b.ordersCount - a.ordersCount)
      .slice(0, 5);

    return {
      stats: {
        totalProducts: products.length,
        activeProducts: products.filter((p) => p.status === 'active').length,
        draftProducts: products.filter((p) => p.status === 'draft').length,
        archivedProducts: products.filter((p) => p.status === 'archived').length,
        totalCategories: (categoriesRes || []).length,
        activeBrandsCount: brands.filter((b) => b.is_active).length,
        totalVariants: variants.length,
        totalCustomers,
        newCustomersWeek,
        repeatBuyersCount,
        totalOrders: orders.length,
        verifiedPaidOrdersCount: verifiedPaidOrders.length,
        simulatedOrdersCount,
        totalRevenue,
        averageOrderValue,
        refundsTotal,
        activeReturnRequests,
        pendingReviewsCount: reviews.filter((r) => r.moderation_status === 'pending').length,
        pendingOrders,
        completedOrders,
        lowStockCount: lowStockVariants.length,
        outOfStockCount: outOfStockVariants.length,
        healthyVariantsCount,
        totalStockUnits: variants.reduce((sum, v) => sum + Number(v.stock_quantity || 0), 0),
      },
      orderStatusDistribution,
      lowStockVariants: [...outOfStockVariants, ...lowStockVariants].slice(0, 8),
      recentOrders: orders.slice(0, 8),
      topCustomers,
      paidOrderSeries: verifiedPaidOrders.map((o) => ({
        amount: Number(o.total_amount || 0),
        created_at: o.created_at,
      })),
      notifications: notificationsRes || [],
      activityLogs: logsRes || [],
    };
  },

  async getSidebarCounts() {
    const sb = requireSupabase();
    const [variantsRes, ordersRes, reviewsRes] = await Promise.all([
      execQuery(sb.from('product_variants').select('stock_quantity, low_stock_threshold, is_active'), 'Failed to load stock alerts.'),
      execQuery(sb.from('orders').select('order_status'), 'Failed to load order counts.'),
      execQuery(sb.from('reviews').select('moderation_status'), 'Failed to load review counts.'),
    ]);
    const stockAlerts = (variantsRes || []).filter(
      (v) => v.is_active && Number(v.stock_quantity) <= Number(v.low_stock_threshold)
    ).length;
    const pendingOrders = (ordersRes || []).filter((o) =>
      ['pending', 'confirmed', 'processing', 'packed'].includes(o.order_status)
    ).length;
    const pendingReviews = (reviewsRes || []).filter((r) => r.moderation_status === 'pending').length;
    return { stockAlerts, pendingOrders, pendingReviews };
  },
};
