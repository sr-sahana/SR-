import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getErrorMessage, isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { resolveHasPermission } from '../utils/permissions';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [role, setRole] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [staffTemplates, setStaffTemplates] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadUserIdentity = useCallback(async (currentSession) => {
    if (!supabase || !currentSession?.user) {
      setProfile(null);
      setRole(null);
      setPermissions([]);
      setStaffTemplates([]);
      setLoading(false);
      return;
    }

    try {
      const userId = currentSession.user.id;
      const [{ data: prof, error: profErr }, { data: roleRow, error: roleErr }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
        supabase.from('user_roles').select('role').eq('user_id', userId).maybeSingle(),
      ]);

      if (profErr) throw profErr;
      if (roleErr) throw roleErr;

      const resolvedRole = roleRow?.role || 'customer';
      setProfile(prof || null);
      setRole(resolvedRole);

      if (resolvedRole === 'staff' && prof?.is_active) {
        // Try upgraded Phase 3 RPC first, fallback to direct staff_permissions table if migration pending
        const { data: ctxData, error: ctxErr } = await supabase.rpc('get_my_staff_context');
        if (!ctxErr && ctxData?.permissions) {
          setPermissions(ctxData.permissions || []);
          setStaffTemplates(ctxData.templates || []);
        } else {
          const { data: rawPerms } = await supabase
            .from('staff_permissions')
            .select('permission_key')
            .eq('user_id', userId);
          setPermissions((rawPerms || []).map((r) => r.permission_key));
          setStaffTemplates([]);
        }
      } else {
        setPermissions([]);
        setStaffTemplates([]);
      }
    } catch {
      setProfile(null);
      setRole(null);
      setPermissions([]);
      setStaffTemplates([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      loadUserIdentity(data.session ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      setLoading(true);
      loadUserIdentity(nextSession ?? null);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadUserIdentity]);

  const signInAdmin = async (email, password) => {
    if (!supabase) {
      throw new Error('Supabase environment variables are not configured.');
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(getErrorMessage(error, 'Sign in failed.'));

    const userId = data.user.id;
    const [{ data: prof }, { data: roleRow }] = await Promise.all([
      supabase.from('profiles').select('is_active, full_name, email').eq('id', userId).maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', userId).maybeSingle(),
    ]);

    if (!prof?.is_active) {
      await supabase.auth.signOut();
      throw new Error('This account has been deactivated.');
    }

    if (roleRow?.role !== 'admin') {
      await supabase.auth.signOut();
      throw new Error('Access denied. Administrator role is required for this portal.');
    }

    setSession(data.session);
    setProfile(prof);
    setRole('admin');
    return data;
  };

  const signInCustomer = async (email, password) => {
    if (!supabase) throw new Error('Supabase environment variables are not configured.');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(getErrorMessage(error, 'Sign in failed.'));

    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();

    if (prof && !prof.is_active) {
      await supabase.auth.signOut();
      throw new Error('This account has been deactivated. Please contact store support.');
    }

    await loadUserIdentity(data.session);
    return data;
  };

  const signInStaff = async (email, password) => {
    if (!supabase) throw new Error('Supabase environment variables are not configured.');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(getErrorMessage(error, 'Sign in failed.'));

    const userId = data.user.id;
    const [{ data: prof }, { data: roleRow }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', userId).maybeSingle(),
    ]);

    if (!prof?.is_active) {
      await supabase.auth.signOut();
      throw new Error('Your staff account is inactive or suspended. Contact an Administrator.');
    }

    if (roleRow?.role !== 'staff') {
      await supabase.auth.signOut();
      throw new Error(
        roleRow?.role === 'admin'
          ? 'Administrator accounts should sign in via the Admin Portal (/admin/login).'
          : 'Access denied. Staff role is required for the Staff Panel.'
      );
    }

    await loadUserIdentity(data.session);
    try {
      await supabase.rpc('staff_record_auth_event', { p_action: 'staff_login' });
    } catch {
      // Non-blocking audit log fallback before migration 0003
    }
    return data;
  };

  const signUpCustomer = async ({ email, password, fullName }) => {
    if (!supabase) throw new Error('Supabase environment variables are not configured.');
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
      },
    });
    if (error) throw new Error(getErrorMessage(error, 'Registration failed.'));
    if (data.session) {
      await loadUserIdentity(data.session);
    }
    return data;
  };

  const requestPasswordReset = async (email) => {
    if (!supabase) throw new Error('Supabase environment variables are not configured.');
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw new Error(getErrorMessage(error, 'Could not send reset email.'));
  };

  const updatePassword = async (newPassword) => {
    if (!supabase) throw new Error('Supabase environment variables are not configured.');
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(getErrorMessage(error, 'Password update failed.'));
  };

  const updateProfile = async (updates) => {
    if (!supabase || !session?.user) throw new Error('Not authenticated.');
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', session.user.id)
      .select()
      .single();
    if (error) throw new Error(getErrorMessage(error, 'Could not update profile.'));
    setProfile(data);
    return data;
  };

  const signOut = async () => {
    if (supabase) {
      if (role === 'staff') {
        try {
          await supabase.rpc('staff_record_auth_event', { p_action: 'staff_logout' });
        } catch {
          // ignore if pre-migration
        }
      }
      await supabase.auth.signOut();
    }
    setSession(null);
    setProfile(null);
    setRole(null);
    setPermissions([]);
    setStaffTemplates([]);
  };

  const hasPermission = useCallback(
    (required) => resolveHasPermission(permissions, role, Boolean(profile?.is_active), required),
    [permissions, role, profile]
  );

  const refreshIdentity = useCallback(() => loadUserIdentity(session), [loadUserIdentity, session]);

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    role,
    permissions,
    staffTemplates,
    isAdmin: Boolean(session && role === 'admin' && profile?.is_active),
    isStaff: Boolean(session && role === 'staff' && profile?.is_active),
    isAuthenticated: Boolean(session && profile?.is_active !== false),
    loading,
    hasPermission,
    refreshIdentity,
    signInAdmin,
    signInStaff,
    signInCustomer,
    signUpCustomer,
    requestPasswordReset,
    updatePassword,
    updateProfile,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
