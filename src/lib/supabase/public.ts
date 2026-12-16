import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * A Supabase client for data anyone may read. It uses the publishable key and
 * never carries a user's session, so row-level security treats it as a visitor.
 * Signed-in access gets its own client when accounts are added.
 */
export function createPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase is not configured. Copy .env.example to .env.local and fill it in.");
  }

  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
