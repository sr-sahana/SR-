import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';

/** Minimal transport stub so @supabase/supabase-js initializes cleanly on Node 20 without Realtime WS usage. */
class DisabledWebSocketTransport {
  constructor() {
    throw new Error('Supabase Realtime WebSockets are disabled on the REST API server.');
  }
}

const SERVER_CLIENT_OPTIONS = {
  auth: { autoRefreshToken: false, persistSession: false },
  realtime: { transport: DisabledWebSocketTransport },
};

/** Public-key Supabase client used to validate incoming user JWTs. */
export const supabaseAuthClient =
  env.supabaseUrl && env.supabasePublicKey
    ? createClient(env.supabaseUrl, env.supabasePublicKey, SERVER_CLIENT_OPTIONS)
    : null;

/** Creates a per-request Supabase client scoped to an authenticated user's JWT. */
export function createSupabaseUserClient(accessToken) {
  if (!env.supabaseUrl || !env.supabasePublicKey || !accessToken) return null;
  return createClient(env.supabaseUrl, env.supabasePublicKey, {
    ...SERVER_CLIENT_OPTIONS,
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

/** Privileged service-role client for trusted server-only operations (never exposed to frontend). */
export const supabaseAdmin =
  env.supabaseUrl && env.supabaseServiceRoleKey
    ? createClient(env.supabaseUrl, env.supabaseServiceRoleKey, SERVER_CLIENT_OPTIONS)
    : null;
