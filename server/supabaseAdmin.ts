import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedAdminClient: SupabaseClient | null | undefined;
let cachedConfigSignature = '';

/** Reads server-only Supabase credentials without ever exposing them to browser bundles. */
function readServerSupabaseConfig(): {
  supabaseUrl: string | null;
  serviceRoleKey: string | null;
} {
  const rawUrl =
    process.env.SUPABASE_URL?.trim() || process.env.VITE_SUPABASE_URL?.trim() || null;
  const supabaseUrl = rawUrl ? rawUrl.replace(/\/+$/, '').replace(/\/rest\/v1$/i, '') : null;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || null;
  return { supabaseUrl, serviceRoleKey };
}

/** Reports whether server-side privileged Supabase credentials are configured. */
export function isSupabaseAdminConfigured(): boolean {
  const { supabaseUrl, serviceRoleKey } = readServerSupabaseConfig();
  return Boolean(supabaseUrl && serviceRoleKey);
}

/**
 * Returns the shared server-side Supabase admin client (service_role).
 * Strictly server-only — never import this module from src/.
 */
export function getSupabaseAdminClient(): SupabaseClient | null {
  const { supabaseUrl, serviceRoleKey } = readServerSupabaseConfig();
  if (!supabaseUrl || !serviceRoleKey) {
    return null;
  }

  const signature = `${supabaseUrl}|${serviceRoleKey.slice(0, 8)}`;
  if (cachedAdminClient && cachedConfigSignature === signature) {
    return cachedAdminClient;
  }

  cachedConfigSignature = signature;
  cachedAdminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return cachedAdminClient;
}
