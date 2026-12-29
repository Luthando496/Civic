import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import { supabaseEnv } from "./env";

/**
 * A Supabase client that acts as the signed-in visitor, using the session in
 * their cookies. Row-level security decides what it may read and change.
 * Create a new one for every request; never share it between requests.
 */
export async function createSessionClient() {
  const cookieStore = await cookies();
  const { url, key } = supabaseEnv();

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            // httpOnly: scripts in the page cannot read the login. Only our server does.
            cookieStore.set(name, value, { ...options, httpOnly: true, secure: process.env.NODE_ENV === "production" });
          }
        } catch {
          // Server Components may not set cookies. src/proxy.ts refreshes the
          // session before they render, so nothing is lost.
        }
      },
    },
  });
}
