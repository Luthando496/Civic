import { createSessionClient } from "@/lib/supabase/server";

/**
 * Turns the one-time code from an email link into a login. It only works in the
 * browser that asked for the email.
 */
export async function exchangeEmailCode(code: string) {
  const supabase = await createSessionClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  return !error;
}
