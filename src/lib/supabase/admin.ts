import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "./env";

/**
 * A client that ignores row level security. It exists for the few jobs the
 * browser keys are deliberately not allowed to do (storing photos, signing
 * links to them). `server-only` makes the build fail if a browser component
 * ever imports this file.
 *
 * Only call it after the code has already checked who the user is and that the
 * action is theirs to take. It never runs on behalf of a form value.
 */
export function createAdminClient() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error("SUPABASE_SECRET_KEY is not set (see .env.example).");
  return createClient(supabaseEnv().url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
