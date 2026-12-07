/**
 * Canonical SR Clothing Staff RBAC Permission Catalogue & Helpers.
 * Kept synchronized with public.has_staff_permission() in Supabase PostgreSQL.
 */

export const PERMISSION_GROUPS = [
  {
    group: 'Dashboard & Reports',
    items: [
      { key: 'view_staff_dashboard', label: 'View Staff Dashboard', description: 'Access main operational staff overview.' },
      { key: 'view_assigned_tasks', label: 'View Assigned Tasks', description: 'See tasks assigned to the staff member.' },
      { key: 'view_staff_reports', label: 'View Staff Reports', description: 'View personal operational performance summaries.' },
      { key: 'view_assigned_performance', label: 'View Own Performance', description: 'Inspect recorded order/task throughput metrics.' },
    ],
  },
  {
    group: 'Orders & Fulfillment',
    items: [
      { key: 'view_orders', label: 'View All Orders', description: 'View order queue, items, and delivery summaries.' },
      { key: 'view_assigned_orders', label: 'View Assigned Orders Only', description: 'Access orders explicitly assigned to self.' },
      { key: 'process_orders', label: 'Process Orders', description: 'Confirm and advance orders to processing.' },
      { key: 'update_order_status', label: 'Update Order Status', description: 'Perform permitted order state transitions.' },
      { key: 'update_packing', label: 'Update Packing', description: 'Move order packing status from unpacked to packed.' },
      { key: 'cancel_orders', label: 'Cancel Orders', description: 'Cancel unshipped orders with optional stock restore.' },
    ],
  },
  {
    group: 'Shipping & Dispatch',
    items: [
      { key: 'view_shipments', label: 'View Shipments', description: 'Inspect dispatch queue and tracking history.' },
      { key: 'update_shipping', label: 'Update Shipping Status', description: 'Mark orders dispatched, in transit, or delivered.' },
      { key: 'assign_courier', label: 'Assign Courier', description: 'Set or update courier carrier name.' },
      { key: 'update_tracking', label: 'Update Tracking Number', description: 'Record or update shipment tracking numbers.' },
    ],
  },
  {
    group: 'Products & Inventory',
    items: [
      { key: 'view_products', label: 'View Products', description: 'Browse catalog products and variant matrices.' },
      { key: 'view_inventory', label: 'View Inventory', description: 'Inspect live stock levels and low-stock alerts.' },
      { key: 'update_inventory', label: 'Adjust Inventory Stock', description: 'Perform positive or negative audited stock adjustments.' },
      { key: 'restock_inventory', label: 'Restock Inventory', description: 'Record positive restock additions only.' },
      { key: 'view_inventory_movements', label: 'View Stock Movements', description: 'Inspect historical stock movement ledger.' },
    ],
  },
  {
    group: 'Customers & Support',
    items: [
      { key: 'view_customers', label: 'View Customers', description: 'Search customer profiles needed for operations.' },
      { key: 'view_customer_contact', label: 'View Customer Contact', description: 'View customer phone and delivery addresses.' },
      { key: 'assist_customers', label: 'Assist Customers', description: 'Access customer profiles and add support notes.' },
      { key: 'view_customer_orders', label: 'View Customer Orders', description: 'Review customer order history for assistance.' },
      { key: 'view_support', label: 'View Support & Returns', description: 'Inspect support tickets and return requests.' },
      { key: 'manage_support_tickets', label: 'Manage Support Tickets', description: 'Update ticket states across support queue.' },
      { key: 'respond_to_support', label: 'Respond to Support', description: 'Respond and add notes on assigned support cases.' },
      { key: 'manage_returns', label: 'Manage Returns', description: 'Review and process customer return/exchange requests.' },
    ],
  },
  {
    group: 'Tasks, Notifications & Profile',
    items: [
      { key: 'view_tasks', label: 'View Tasks', description: 'Access assigned task workspace.' },
      { key: 'complete_tasks', label: 'Update & Complete Tasks', description: 'Move assigned tasks to in-progress or completed.' },
      { key: 'view_staff_notifications', label: 'View Notifications', description: 'Read private staff notifications.' },
      { key: 'mark_staff_notifications_read', label: 'Mark Notifications Read', description: 'Mark own notifications as read.' },
      { key: 'view_own_activity', label: 'View Own Activity', description: 'Read own immutable audit trail.' },
      { key: 'manage_own_profile', label: 'Manage Own Profile', description: 'Edit permitted personal profile info.' },
    ],
  },
];

export const ALL_STAFF_PERMISSIONS = PERMISSION_GROUPS.flatMap((g) => g.items);

export const VALID_ORDER_TRANSITIONS = {
  pending: ['confirmed', 'processing'],
  confirmed: ['processing', 'packed'],
  processing: ['packed', 'shipped'],
  packed: ['shipped'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
  returned: [],
};

export function resolveHasPermission(permissions = [], role = 'customer', isActive = false, required) {
  if (!isActive) return false;
  if (role === 'admin') return true;
  if (role !== 'staff') return false;
  if (!required) return true;
  const list = Array.isArray(required) ? required : [required];
  return list.some((key) => permissions.includes(key));
}
