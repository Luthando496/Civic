import { createSessionClient } from "@/lib/supabase/server";

export async function getProfile(userId: string) {
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("display_name, suburb")
    .eq("id", userId)
    .single();
  if (error) throw new Error(`Could not load your profile: ${error.message}`);
  return { displayName: data.display_name, suburb: data.suburb ?? "" };
}
