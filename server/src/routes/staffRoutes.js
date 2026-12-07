import express from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { supabaseAdmin } from '../lib/supabaseAdmin.js';

const router = express.Router();

/**
 * Trusted Admin-only staff user creation & invitation endpoint.
 * Never exposes service_role credentials to frontend code.
 */
router.post('/', requireAuth, requireRole(['admin']), async (req, res, next) => {
  try {
    if (!supabaseAdmin) {
      return res.status(503).json({
        error: 'SUPABASE_SERVICE_ROLE_KEY is not configured on the backend server.',
      });
    }

    const { email, password, full_name = '', phone = '', template_ids = [], permissions = [] } = req.body || {};
    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'Valid staff email is required.' });
    }

    let createdUser;
    if (password && password.length >= 6) {
      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email: email.trim(),
        password,
        email_confirm: true,
        user_metadata: { full_name: full_name.trim() },
      });
      if (error) return res.status(400).json({ error: error.message });
      createdUser = data.user;
    } else {
      const { data, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(email.trim(), {
        data: { full_name: full_name.trim() },
      });
      if (error) return res.status(400).json({ error: error.message });
      createdUser = data.user;
    }

    const userId = createdUser.id;
    await supabaseAdmin.from('profiles').upsert({
      id: userId,
      email: email.trim(),
      full_name: full_name.trim() || email.split('@')[0],
      phone: phone?.trim() || null,
      is_active: true,
    });

    await supabaseAdmin.from('user_roles').upsert(
      { user_id: userId, role: 'staff', assigned_by: req.auth.user.id },
      { onConflict: 'user_id' }
    );

    if (Array.isArray(permissions) && permissions.length > 0) {
      await supabaseAdmin.from('staff_permissions').insert(
        permissions.map((permission_key) => ({
          user_id: userId,
          permission_key,
          granted_by: req.auth.user.id,
        }))
      );
    }

    if (Array.isArray(template_ids) && template_ids.length > 0) {
      await supabaseAdmin.from('user_role_templates').insert(
        template_ids.map((template_id) => ({
          user_id: userId,
          template_id,
          assigned_by: req.auth.user.id,
        }))
      );
    }

    await supabaseAdmin.from('staff_activity_logs').insert({
      actor_id: req.auth.user.id,
      actor_email: req.auth.profile?.email || req.auth.user.email,
      action: 'admin_provision_staff_user',
      entity_type: 'user_role',
      entity_id: userId,
      details: { email: email.trim(), template_ids, permissions },
    });

    return res.status(201).json({
      id: userId,
      email: createdUser.email,
      role: 'staff',
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
