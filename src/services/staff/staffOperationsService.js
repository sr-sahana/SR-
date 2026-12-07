import { requireSupabase } from '../../lib/supabaseClient';
import { execQuery } from '../crudHelper';

export const staffOperationsService = {
  async getDashboardData({ userId, hasPermission }) {
    const sb = requireSupabase();
    const result = {
      orders: [],
      lowStockVariants: [],
      tasks: [],
      notifications: [],
      supportTickets: [],
      returnRequests: [],
      activities: [],
    };

    const jobs = [];

    if (hasPermission(['view_orders', 'view_assigned_orders', 'update_packing', 'view_shipments'])) {
      jobs.push(
        sb
          .from('orders')
          .select('id, order_number, order_status, packing_status, shipping_status, courier_name, tracking_number, created_at')
          .order('created_at', { ascending: false })
          .limit(30)
          .then(({ data }) => {
            result.orders = data || [];
          })
      );
    }

    if (hasPermission(['view_inventory', 'update_inventory', 'restock_inventory'])) {
      jobs.push(
        sb
          .from('product_variants')
          .select('id, sku, stock_quantity, low_stock_threshold, product:products(name)')
          .order('stock_quantity', { ascending: true })
          .limit(40)
          .then(({ data }) => {
            result.lowStockVariants = (data || []).filter(
              (v) => v.stock_quantity <= v.low_stock_threshold
            );
          })
      );
    }

    if (hasPermission(['view_tasks', 'view_assigned_tasks', 'complete_tasks'])) {
      jobs.push(
        sb
          .from('staff_tasks')
          .select('*, order:orders(id, order_number)')
          .eq('assigned_to', userId)
          .order('created_at', { ascending: false })
          .limit(20)
          .then(({ data }) => {
            result.tasks = data || [];
          })
      );
    }

    if (hasPermission(['view_staff_notifications'])) {
      jobs.push(
        sb
          .from('staff_notifications')
          .select('*')
          .eq('recipient_id', userId)
          .order('created_at', { ascending: false })
          .limit(10)
          .then(({ data }) => {
            result.notifications = data || [];
          })
      );
    }

    if (hasPermission(['view_support', 'manage_support_tickets', 'respond_to_support'])) {
      jobs.push(
        sb
          .from('support_tickets')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(15)
          .then(({ data }) => {
            result.supportTickets = data || [];
          })
      );
      jobs.push(
        sb
          .from('return_requests')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(15)
          .then(({ data }) => {
            result.returnRequests = data || [];
          })
      );
    }

    if (hasPermission(['view_own_activity'])) {
      jobs.push(
        sb
          .from('staff_activity_logs')
          .select('*')
          .eq('actor_id', userId)
          .order('created_at', { ascending: false })
          .limit(10)
          .then(({ data }) => {
            result.activities = data || [];
          })
      );
    }

    await Promise.allSettled(jobs);
    return result;
  },

  async listOrders() {
    const sb = requireSupabase();
    return execQuery(
      sb
        .from('orders')
        .select(`
          id, order_number, user_id, shipping_address_snapshot, shipping_method_name,
          order_status, packing_status, shipping_status, tracking_number, courier_name,
          customer_notes, admin_notes, created_at, updated_at,
          customer:profiles(id, full_name, email, phone),
          items:order_items(id, product_name, sku, size_label, colour_name, quantity)
        `)
        .order('created_at', { ascending: false }),
      'Failed to load authorized orders.'
    );
  },

  async getOrderDetail(orderId) {
    const sb = requireSupabase();
    const [order, eventsRes] = await Promise.all([
      execQuery(
        sb
          .from('orders')
          .select(`
            id, order_number, user_id, shipping_address_snapshot, shipping_method_name,
            order_status, packing_status, shipping_status, tracking_number, courier_name,
            customer_notes, admin_notes, created_at, updated_at,
            customer:profiles(id, full_name, email, phone),
            items:order_items(id, product_name, brand_line_name, sku, size_label, colour_name, quantity),
            returns:return_requests(*)
          `)
          .eq('id', orderId)
          .single(),
        'Failed to load order details.'
      ),
      sb
        .from('shipment_events')
        .select('*')
        .eq('order_id', orderId)
        .order('created_at', { ascending: false }),
    ]);

    return {
      ...order,
      shipmentEvents: eventsRes.data || [],
    };
  },

  async updateOrderWorkflow({ orderId, orderStatus = null, packingStatus = null, note = null }) {
    const sb = requireSupabase();
    return execQuery(
      sb.rpc('staff_update_order_workflow', {
        p_order_id: orderId,
        p_order_status: orderStatus,
        p_packing_status: packingStatus,
        p_note: note,
      }),
      'Failed to update order workflow.'
    );
  },

  async updateShipment({ orderId, shippingStatus, courierName = null, trackingNumber = null, note = '' }) {
    const sb = requireSupabase();
    return execQuery(
      sb.rpc('staff_update_shipment', {
        p_order_id: orderId,
        p_shipping_status: shippingStatus,
        p_courier_name: courierName,
        p_tracking_number: trackingNumber,
        p_note: note,
      }),
      'Failed to update shipment.'
    );
  },

  async cancelOrder({ orderId, restock = true, reason = 'Cancelled by authorized staff' }) {
    const sb = requireSupabase();
    return execQuery(
      sb.rpc('staff_cancel_order', {
        p_order_id: orderId,
        p_restock: Boolean(restock),
        p_reason: reason,
      }),
      'Failed to cancel order.'
    );
  },

  async listProductsForStaff() {
    const sb = requireSupabase();
    return execQuery(
      sb
        .from('products')
        .select(`
          id, name, slug, base_sku, department, fabric, fit, status, is_new_arrival, is_best_seller,
          category:categories(name),
          brand_line:brand_lines(name),
          variants:product_variants(id, sku, stock_quantity, low_stock_threshold, is_active, size:sizes(code), colour:colours(name, hex_code))
        `)
        .order('created_at', { ascending: false }),
      'Failed to load products.'
    );
  },

  async listInventoryVariants() {
    const sb = requireSupabase();
    return execQuery(
      sb
        .from('product_variants')
        .select(`
          id, sku, stock_quantity, low_stock_threshold, is_active, updated_at,
          product:products(id, name, base_sku, department, status),
          size:sizes(code, label),
          colour:colours(name, hex_code)
        `)
        .order('stock_quantity', { ascending: true }),
      'Failed to load inventory variants.'
    );
  },

  async adjustVariantStock({ variantId, delta, movementType, reason }) {
    const sb = requireSupabase();
    return execQuery(
      sb.rpc('staff_adjust_variant_stock', {
        p_variant_id: variantId,
        p_delta: Number(delta),
        p_movement_type: movementType,
        p_reason: reason,
      }),
      'Failed to adjust stock.'
    );
  },

  async listInventoryMovements(limit = 100) {
    const sb = requireSupabase();
    return execQuery(
      sb
        .from('inventory_movements')
        .select(`
          id, movement_type, quantity_change, previous_stock, new_stock, reason, created_at,
          variant:product_variants(id, sku, product:products(name), size:sizes(code), colour:colours(name)),
          actor:profiles(full_name, email)
        `)
        .order('created_at', { ascending: false })
        .limit(limit),
      'Failed to load inventory movement history.'
    );
  },

  async listCustomersForSupport(canViewOrders = false, canViewAddresses = false) {
    const sb = requireSupabase();
    const selectStr = canViewAddresses ? 'id, full_name, email, phone, is_active, created_at, addresses(*)' : 'id, full_name, email, phone, is_active, created_at';
    const [profiles, ordersRes] = await Promise.all([
      execQuery(sb.from('profiles').select(selectStr).order('created_at', { ascending: false }), 'Failed to load customer records.'),
      canViewOrders
        ? sb.from('orders').select('id, user_id, order_number, order_status, shipping_status, created_at').order('created_at', { ascending: false })
        : Promise.resolve({ data: [] }),
    ]);

    const orderMap = new Map();
    for (const o of ordersRes.data || []) {
      const list = orderMap.get(o.user_id) || [];
      list.push(o);
      orderMap.set(o.user_id, list);
    }

    return (profiles || []).map((c) => ({
      ...c,
      orders: orderMap.get(c.id) || [],
    }));
  },

  async listSupportTickets() {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('support_tickets')
      .select('*, customer:profiles!support_tickets_customer_id_fkey(id, full_name, email, phone), order:orders(id, order_number, order_status)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message || 'Failed to load support tickets.');
    return data || [];
  },

  async updateSupportTicket({ ticketId, status = null, internalNote = null, resolutionSummary = null }) {
    const sb = requireSupabase();
    return execQuery(
      sb.rpc('staff_update_support_ticket', {
        p_ticket_id: ticketId,
        p_status: status,
        p_internal_note: internalNote,
        p_resolution_summary: resolutionSummary,
      }),
      'Failed to update support ticket.'
    );
  },

  async listReturnRequests() {
    const sb = requireSupabase();
    return execQuery(
      sb
        .from('return_requests')
        .select('*, order:orders(id, order_number, order_status), customer:profiles!return_requests_user_id_fkey(id, full_name, email)')
        .order('created_at', { ascending: false }),
      'Failed to load return requests.'
    );
  },

  async updateReturnRequest({ returnId, status, note = '' }) {
    const sb = requireSupabase();
    return execQuery(
      sb.rpc('staff_update_return_request', {
        p_return_id: returnId,
        p_status: status,
        p_note: note,
      }),
      'Failed to update return request.'
    );
  },

  async listMyTasks(userId) {
    const sb = requireSupabase();
    return execQuery(
      sb
        .from('staff_tasks')
        .select('*, order:orders(id, order_number, order_status)')
        .eq('assigned_to', userId)
        .order('created_at', { ascending: false }),
      'Failed to load assigned tasks.'
    );
  },

  async updateMyTaskStatus({ taskId, status, completionNotes = null }) {
    const sb = requireSupabase();
    return execQuery(
      sb.rpc('staff_update_task_status', {
        p_task_id: taskId,
        p_status: status,
        p_completion_notes: completionNotes,
      }),
      'Failed to update task.'
    );
  },

  async listMyNotifications(userId) {
    const sb = requireSupabase();
    return execQuery(
      sb
        .from('staff_notifications')
        .select('*')
        .eq('recipient_id', userId)
        .order('created_at', { ascending: false }),
      'Failed to load notifications.'
    );
  },

  async markNotificationRead(notificationId = null) {
    const sb = requireSupabase();
    return execQuery(
      sb.rpc('staff_mark_notification_read', { p_notification_id: notificationId }),
      'Failed to mark notification read.'
    );
  },

  async listMyActivity(userId, limit = 150) {
    const sb = requireSupabase();
    return execQuery(
      sb
        .from('staff_activity_logs')
        .select('*')
        .eq('actor_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit),
      'Failed to load activity history.'
    );
  },

  async getMyPerformanceSummary(userId, days = 30) {
    const sb = requireSupabase();
    const since = new Date(Date.now() - days * 86400000).toISOString();

    const [logsRes, tasksRes] = await Promise.all([
      sb
        .from('staff_activity_logs')
        .select('action, created_at')
        .eq('actor_id', userId)
        .gte('created_at', since),
      sb
        .from('staff_tasks')
        .select('status, created_at, completed_at')
        .eq('assigned_to', userId),
    ]);

    const logs = logsRes.data || [];
    const tasks = tasksRes.data || [];
    const completedTasks = tasks.filter((t) => t.status === 'completed' && t.completed_at);
    const durationsHrs = completedTasks
      .map((t) => (new Date(t.completed_at) - new Date(t.created_at)) / 3600000)
      .filter((h) => Number.isFinite(h) && h >= 0);

    return {
      periodDays: days,
      totalActions: logs.length,
      ordersProcessed: logs.filter((l) => l.action === 'staff_order_status_update' || l.action === 'staff_order_workflow_update').length,
      ordersPacked: logs.filter((l) => l.action === 'staff_packing_update' || l.action === 'staff_order_workflow_update').length,
      shipmentsUpdated: logs.filter((l) => l.action === 'staff_shipment_update').length,
      inventoryOperations: logs.filter((l) => l.action === 'stock_adjustment').length,
      supportActions: logs.filter((l) => l.action === 'staff_support_ticket_update' || l.action === 'staff_return_update').length,
      tasksCompleted: completedTasks.length,
      tasksPending: tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress').length,
      avgTaskHours:
        durationsHrs.length > 0
          ? Number((durationsHrs.reduce((a, b) => a + b, 0) / durationsHrs.length).toFixed(1))
          : null,
    };
  },
};
