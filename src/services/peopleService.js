import { requireSupabase } from '../lib/supabaseClient';
import { execQuery, logActivity } from './crudHelper';

export const STAFF_PERMISSION_OPTIONS = [
  { key: 'view_orders', label: 'View Orders', description: 'Inspect order summaries and item lists' },
  { key: 'process_orders', label: 'Process Orders', description: 'Confirm and move orders into processing' },
  { key: 'update_packing', label: 'Update Packing', description: 'Change packing status from unpacked to packed' },
  { key: 'update_shipping', label: 'Update Shipping', description: 'Update tracking ID, courier, and dispatch status' },
  { key: 'view_inventory', label: 'View Inventory', description: 'Read-only access to variant stock levels' },
  { key: 'assist_customers', label: 'Assist Customers', description: 'View customer contact details for support' },
  { key: 'view_support', label: 'View Support & Returns', description: 'Review customer return and support requests' },
];

export const peopleService = {
  async listCustomers() {
    const sb = requireSupabase();
    const [profiles, roles, orders] = await Promise.all([
      execQuery(
        sb.from('profiles').select('*, addresses(*)').order('created_at', { ascending: false }),
        'Failed to load profiles.'
      ),
      execQuery(sb.from('user_roles').select('user_id, role'), 'Failed to load user roles.'),
      execQuery(sb.from('orders').select('id, user_id, order_number, total_amount, order_status, created_at'), 'Failed to load order summary.'),
    ]);

    const roleByUser = new Map(roles.map((r) => [r.user_id, r.role]));
    const ordersByUser = new Map();
    for (const o of orders || []) {
      const list = ordersByUser.get(o.user_id) || [];
      list.push(o);
      ordersByUser.set(o.user_id, list);
    }

    return (profiles || [])
      .filter((p) => (roleByUser.get(p.id) || 'customer') === 'customer')
      .map((p) => {
        const userOrders = ordersByUser.get(p.id) || [];
        const totalSpend = userOrders
          .filter((o) => o.order_status !== 'cancelled')
          .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
        return {
          ...p,
          role: 'customer',
          orders: userOrders,
          orderCount: userOrders.length,
          totalSpend,
        };
      });
  },

  async setAccountActive(userId, isActive) {
    const sb = requireSupabase();
    const updated = await execQuery(
      sb.from('profiles').update({ is_active: isActive }).eq('id', userId).select().single(),
      'Failed to update account status.'
    );
    await logActivity(isActive ? 'activate_user' : 'deactivate_user', 'profile', userId, { isActive });
    return updated;
  },

  async listStaffAndCandidates() {
    const sb = requireSupabase();
    const [profiles, roles, perms] = await Promise.all([
      execQuery(sb.from('profiles').select('*').order('created_at', { ascending: false }), 'Failed to load users.'),
      execQuery(sb.from('user_roles').select('user_id, role'), 'Failed to load roles.'),
      execQuery(sb.from('staff_permissions').select('user_id, permission_key'), 'Failed to load staff permissions.'),
    ]);

    const roleMap = new Map(roles.map((r) => [r.user_id, r.role]));
    const permMap = new Map();
    for (const row of perms || []) {
      const set = permMap.get(row.user_id) || [];
      set.push(row.permission_key);
      permMap.set(row.user_id, set);
    }

    return (profiles || []).map((p) => ({
      ...p,
      role: roleMap.get(p.id) || 'customer',
      permissions: permMap.get(p.id) || [],
    }));
  },

  async assignStaffRoleAndPermissions(userId, role, permissions = []) {
    const sb = requireSupabase();
    await execQuery(
      sb.from('user_roles').upsert({ user_id: userId, role }, { onConflict: 'user_id' }),
      'Failed to update user role.'
    );

    await execQuery(sb.from('staff_permissions').delete().eq('user_id', userId), 'Failed to reset permissions.');

    if (role === 'staff' && permissions.length > 0) {
      const rows = permissions.map((permission_key) => ({ user_id: userId, permission_key }));
      await execQuery(sb.from('staff_permissions').insert(rows), 'Failed to assign staff permissions.');
    }

    await logActivity('update_staff_role_permissions', 'user_role', userId, { role, permissions });
  },
};
