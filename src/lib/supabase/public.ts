import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { supabaseEnv } from "./env";

/**
 * A Supabase client for data anyone may read. It uses the publishable key and
 * never carries a user's session, so row-level security treats it as a visitor.
 * For anything that depends on who is signed in, use `server.ts`.
 */
export function createPublicClient() {
  const { url, key } = supabaseEnv();
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
