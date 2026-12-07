import { requireSupabase, supabase } from '../../lib/supabaseClient';
import { execQuery, logActivity } from '../crudHelper';

export const staffRbacService = {
  async listRoleTemplates() {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('staff_role_templates')
      .select('*, permissions:staff_role_permissions(permission_key)')
      .order('name');
    if (error) return [];
    return (data || []).map((t) => ({
      ...t,
      permissions: (t.permissions || []).map((p) => p.permission_key),
    }));
  },

  async saveRoleTemplate({ id, name, slug, description, permissions = [], is_active = true }) {
    const sb = requireSupabase();
    const cleanSlug =
      slug ||
      name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '');

    let tpl;
    if (id) {
      tpl = await execQuery(
        sb
          .from('staff_role_templates')
          .update({ name, slug: cleanSlug, description, is_active })
          .eq('id', id)
          .select()
          .single(),
        'Failed to update role template.'
      );
    } else {
      tpl = await execQuery(
        sb
          .from('staff_role_templates')
          .insert({ name, slug: cleanSlug, description, is_active, is_system: false })
          .select()
          .single(),
        'Failed to create role template.'
      );
    }

    await execQuery(
      sb.from('staff_role_permissions').delete().eq('template_id', tpl.id),
      'Failed to reset template permissions.'
    );
    if (permissions.length > 0) {
      await execQuery(
        sb.from('staff_role_permissions').insert(
          permissions.map((permission_key) => ({ template_id: tpl.id, permission_key }))
        ),
        'Failed to save template permissions.'
      );
    }

    await logActivity('save_staff_role_template', 'staff_role_template', tpl.id, {
      name,
      slug: cleanSlug,
      permissions,
    });
    return tpl;
  },

  async listStaffRosterWithRbac() {
    const sb = requireSupabase();
    const [profiles, roles, directPerms] = await Promise.all([
      execQuery(sb.from('profiles').select('*').order('created_at', { ascending: false }), 'Failed to load profiles.'),
      execQuery(sb.from('user_roles').select('user_id, role'), 'Failed to load user roles.'),
      execQuery(sb.from('staff_permissions').select('user_id, permission_key'), 'Failed to load direct permissions.'),
    ]);

    // Phase 3 optional tables (graceful if migration 0003 not applied yet)
    const [tplAssignmentsRes, overridesRes, templates] = await Promise.all([
      sb.from('user_role_templates').select('user_id, template_id'),
      sb.from('staff_permission_overrides').select('user_id, permission_key, effect, reason'),
      this.listRoleTemplates(),
    ]);

    const roleMap = new Map(roles.map((r) => [r.user_id, r.role]));
    const tplById = new Map(templates.map((t) => [t.id, t]));
    const directMap = new Map();
    for (const p of directPerms || []) {
      const list = directMap.get(p.user_id) || [];
      list.push(p.permission_key);
      directMap.set(p.user_id, list);
    }

    const userTplMap = new Map();
    for (const row of tplAssignmentsRes.data || []) {
      const list = userTplMap.get(row.user_id) || [];
      list.push(row.template_id);
      userTplMap.set(row.user_id, list);
    }

    const overrideMap = new Map();
    for (const row of overridesRes.data || []) {
      const list = overrideMap.get(row.user_id) || [];
      list.push(row);
      overrideMap.set(row.user_id, list);
    }

    return (profiles || []).map((p) => {
      const tplIds = userTplMap.get(p.id) || [];
      const tplPerms = new Set();
      tplIds.forEach((id) => {
        (tplById.get(id)?.permissions || []).forEach((k) => tplPerms.add(k));
      });
      const direct = directMap.get(p.id) || [];
      const overrides = overrideMap.get(p.id) || [];
      const grants = overrides.filter((o) => o.effect === 'grant').map((o) => o.permission_key);
      const denials = overrides.filter((o) => o.effect === 'deny').map((o) => o.permission_key);
      const effective = Array.from(new Set([...tplPerms, ...direct, ...grants])).filter(
        (k) => !denials.includes(k)
      );

      return {
        ...p,
        role: roleMap.get(p.id) || 'customer',
        templateIds: tplIds,
        templates: tplIds.map((id) => tplById.get(id)).filter(Boolean),
        directPermissions: direct,
        overrides,
        denials,
        effectivePermissions: effective,
      };
    });
  },

  async saveStaffAccess({
    userId,
    role,
    templateIds = [],
    directPermissions = [],
    deniedPermissions = [],
    fullName,
    phone,
  }) {
    const sb = requireSupabase();

    if (typeof fullName === 'string' || typeof phone === 'string') {
      const profileUpdate = {};
      if (typeof fullName === 'string') profileUpdate.full_name = fullName.trim();
      if (typeof phone === 'string') profileUpdate.phone = phone.trim() || null;
      await execQuery(
        sb.from('profiles').update(profileUpdate).eq('id', userId),
        'Failed to update staff profile.'
      );
    }

    await execQuery(
      sb.from('user_roles').upsert({ user_id: userId, role }, { onConflict: 'user_id' }),
      'Failed to assign role.'
    );

    await execQuery(
      sb.from('staff_permissions').delete().eq('user_id', userId),
      'Failed to clear direct permissions.'
    );

    if (role === 'staff' && directPermissions.length > 0) {
      await execQuery(
        sb
          .from('staff_permissions')
          .insert(directPermissions.map((permission_key) => ({ user_id: userId, permission_key }))),
        'Failed to assign staff permissions.'
      );
    }

    // Apply templates & explicit denials if migration 0003 tables exist
    const tplDel = await sb.from('user_role_templates').delete().eq('user_id', userId);
    if (!tplDel.error && role === 'staff' && templateIds.length > 0) {
      await execQuery(
        sb.from('user_role_templates').insert(templateIds.map((template_id) => ({ user_id: userId, template_id }))),
        'Failed to save staff role templates.'
      );
    }

    const ovDel = await sb.from('staff_permission_overrides').delete().eq('user_id', userId);
    if (!ovDel.error && role === 'staff' && deniedPermissions.length > 0) {
      await execQuery(
        sb
          .from('staff_permission_overrides')
          .insert(
            deniedPermissions.map((permission_key) => ({
              user_id: userId,
              permission_key,
              effect: 'deny',
              reason: 'Explicit administrator denial override',
            }))
          ),
        'Failed to save permission denials.'
      );
    }

    await logActivity('admin_update_staff_rbac', 'user_role', userId, {
      role,
      templateIds,
      directPermissions,
      deniedPermissions,
    });
  },

  async sendPasswordRecovery(email) {
    const sb = requireSupabase();
    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw new Error(error.message || 'Could not initiate password recovery.');
    await logActivity('admin_trigger_password_recovery', 'profile', email, { email });
  },

  async listAdminTasks() {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('staff_tasks')
      .select('*, assignee:profiles!staff_tasks_assigned_to_fkey(id, full_name, email), order:orders(id, order_number)')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) return [];
    return data || [];
  },

  async createStaffTask({ title, instructions, priority, assigned_to, related_order_id = null, due_at = null }) {
    const sb = requireSupabase();
    const task = await execQuery(
      sb
        .from('staff_tasks')
        .insert({
          title,
          instructions: instructions || '',
          priority: priority || 'normal',
          assigned_to,
          related_order_id: related_order_id || null,
          due_at: due_at || null,
        })
        .select()
        .single(),
      'Failed to assign task.'
    );

    // Send private notification to assigned staff member
    await sb.from('staff_notifications').insert({
      recipient_id: assigned_to,
      type: 'task_assigned',
      title: `New Task Assigned: ${title}`,
      message: instructions || `Priority: ${priority || 'normal'}`,
      entity_type: 'staff_task',
      entity_id: task.id,
    });

    await logActivity('admin_create_staff_task', 'staff_task', task.id, { title, assigned_to, priority });
    return task;
  },

  async assignOrderToStaff({ orderId, staffId, notes = '' }) {
    const sb = requireSupabase();
    const row = await execQuery(
      sb
        .from('staff_order_assignments')
        .upsert(
          {
            order_id: orderId,
            staff_id: staffId,
            status: 'assigned',
            notes,
            assigned_at: new Date().toISOString(),
          },
          { onConflict: 'order_id' }
        )
        .select()
        .single(),
      'Failed to assign order.'
    );

    await sb.from('staff_notifications').insert({
      recipient_id: staffId,
      type: 'order_assigned',
      title: 'Order Assigned to You',
      message: notes || 'An administrator assigned an order for operational handling.',
      entity_type: 'order',
      entity_id: orderId,
    });

    await logActivity('admin_assign_order_staff', 'order', orderId, { staffId, notes });
    return row;
  },

  async sendStaffNotification({ recipientId, title, message }) {
    const sb = requireSupabase();
    const row = await execQuery(
      sb
        .from('staff_notifications')
        .insert({
          recipient_id: recipientId,
          type: 'announcement',
          title,
          message,
          entity_type: 'announcement',
          entity_id: recipientId,
        })
        .select()
        .single(),
      'Failed to send staff notification.'
    );
    await logActivity('admin_send_staff_notification', 'staff_notification', row.id, { recipientId, title });
    return row;
  },

  async createStaffViaBackend({ email, password, fullName, phone, roleTemplateIds = [], directPermissions = [] }) {
    const apiBase =
      import.meta.env.VITE_API_BASE_URL?.trim() ||
      import.meta.env.VITE_BACKEND_API_URL?.trim();
    if (!apiBase) {
      throw new Error(
        'Backend provisioning API (VITE_API_BASE_URL) is not configured. Create the user in Supabase Authentication -> Users, then assign their Staff role and permissions here.'
      );
    }
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;
    const res = await window.fetch(`${apiBase.replace(/\/$/, '')}/api/admin/staff`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        email,
        password,
        full_name: fullName,
        phone,
        template_ids: roleTemplateIds,
        permissions: directPermissions,
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(body.error || 'Failed to provision staff account.');
    }
    return body;
  },
};
