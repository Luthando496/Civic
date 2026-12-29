/** Who is signed in, and the guard that protected pages use. */
import { redirect } from "next/navigation";
import { cache } from "react";
import { createSessionClient } from "@/lib/supabase/server";

/** The signed-in person, or null. The token's signature is verified. */
export const getViewer = cache(async () => {
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  return claims ? { id: claims.sub, email: claims.email ?? "" } : null;
});

/** Call at the top of every protected page and Server Action. */
export async function requireUser(returnTo: string) {
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return viewer;
}
