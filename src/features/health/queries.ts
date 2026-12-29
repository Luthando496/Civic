import { createPublicClient } from "@/lib/supabase/public";

/** True when the site can reach its database. Reads one harmless public table. */
export async function databaseIsReachable(): Promise<boolean> {
  try {
    const { error } = await createPublicClient().from("categories").select("id", { head: true, count: "exact" }).limit(1);
    return !error;
  } catch {
    return false;
  }
}
