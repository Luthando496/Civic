/**
 * Who counts as staff, and the guard every staff page and action starts with.
 *
 * The role is read with the person's own login from `user_roles`, which row
 * level security only lets them read for themselves. This guard decides what to
 * show; the database functions re-check the role on every change, so a forged
 * request still fails there.
 */
import { notFound } from "next/navigation";
import { cache } from "react";
import { getViewer, requireUser } from "@/features/auth/session";
import { createSessionClient } from "@/lib/supabase/server";

export type StaffRole = "moderator" | "admin";

export const getStaffRole = cache(async (): Promise<StaffRole | null> => {
  const viewer = await getViewer();
  if (!viewer) return null;
  const supabase = await createSessionClient();
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", viewer.id).maybeSingle();
  return data?.role ?? null;
});

/**
 * Signed-out visitors are sent to log in. Signed-in residents get the normal
 * "not found" page, so the staff area does not announce itself to them.
 */
export async function requireStaff(returnTo: string, options?: { admin?: boolean }) {
  const viewer = await requireUser(returnTo);
  const role = await getStaffRole();
  if (!role || (options?.admin && role !== "admin")) notFound();
  return { ...viewer, role };
}
