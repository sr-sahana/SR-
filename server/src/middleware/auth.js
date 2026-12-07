import {
  createSupabaseUserClient,
  supabaseAdmin,
  supabaseAuthClient,
} from '../lib/supabaseAdmin.js';

/** Verifies the Supabase Bearer JWT and attaches user, role, and permissions to req.auth. */
export async function requireAuth(req, res, next) {
  try {
    const client = supabaseAuthClient || supabaseAdmin;
    if (!client) {
      return res.status(503).json({
        error: 'Supabase environment variables are not configured on the backend server.',
      });
    }

    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const { data, error } = await client.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ error: 'Invalid or expired session token.' });
    }

    const userClient = createSupabaseUserClient(token) || client;
    const dbClient = supabaseAdmin || userClient;
    const [{ data: profile }, { data: roleRow }, { data: perms }] = await Promise.all([
      dbClient
        .from('profiles')
        .select('id, email, full_name, phone, is_active')
        .eq('id', data.user.id)
        .maybeSingle(),
      dbClient.from('user_roles').select('role').eq('user_id', data.user.id).maybeSingle(),
      dbClient.from('staff_permissions').select('permission_key').eq('user_id', data.user.id),
    ]);

    if (profile && !profile.is_active) {
      return res.status(403).json({ error: 'Account is deactivated.' });
    }

    req.auth = {
      user: data.user,
      accessToken: token,
      supabaseUserClient: userClient,
      profile: profile || null,
      role: roleRow?.role || 'customer',
      permissions: (perms || []).map((p) => p.permission_key),
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.auth || !allowedRoles.includes(req.auth.role)) {
      return res.status(403).json({ error: 'Insufficient role privileges.' });
    }
    return next();
  };
}

export function requireStaffPermission(permissionKey) {
  return (req, res, next) => {
    if (!req.auth) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (req.auth.role === 'admin') return next();
    if (req.auth.role === 'staff' && req.auth.permissions.includes(permissionKey)) {
      return next();
    }
    return res.status(403).json({ error: `Missing required permission: ${permissionKey}` });
  };
}
