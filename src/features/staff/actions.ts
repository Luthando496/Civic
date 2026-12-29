"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { field, invalid, type FormState } from "@/features/auth/form-state";
import { NOTE_REQUIRED, REPORT_STATUSES } from "@/features/status/rules";
import { createSessionClient } from "@/lib/supabase/server";
import { requireStaff } from "./session";

/**
 * Every action here follows the same steps: check the person is staff (to give
 * a sensible page), validate the form, then call a database function. The
 * database function checks the role again and does the real work, so a forged
 * request from a resident still fails.
 */

/** Messages written by the database functions that are safe and useful to show. */
const SHOWN_AS_IS = [
  "Moderators only",
  "Only administrators",
  "Your account is suspended",
  "Photo not found",
  "Report not found",
  "Flag not found",
  "User not found",
  "Give a reason",
  "The reason must",
  "The note must",
  "A note is required",
  "That status change is not allowed",
  "You cannot change your own role",
  "You cannot suspend",
];

function failure(error: { message: string }, values?: Record<string, string>): FormState {
  const friendly = SHOWN_AS_IS.some((start) => error.message.startsWith(start));
  return { values, error: friendly ? error.message : "That did not work. Please try again." };
}

function done(message: string): FormState {
  revalidatePath("/staff", "layout");
  return { message };
}

const id = z.uuid();
const optionalText = (max: number) =>
  z.string().trim().max(max, `Use at most ${max} characters.`).transform((v) => (v === "" ? null : v));

export async function changeReportStatus(_: FormState, form: FormData): Promise<FormState> {
  const values = { reportId: field(form, "reportId"), status: field(form, "status"), note: field(form, "note") };
  const parsed = z
    .object({ reportId: id, status: z.enum(REPORT_STATUSES, { error: "Choose a status." }), note: optionalText(500) })
    .safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  if (NOTE_REQUIRED.includes(parsed.data.status) && !parsed.data.note) {
    return { values, fieldErrors: { note: ["Say where this information came from."] } };
  }
  await requireStaff(`/staff/reports/${parsed.data.reportId}`);

  const supabase = await createSessionClient();
  const { error } = await supabase.rpc("change_report_status", {
    p_report_id: parsed.data.reportId,
    p_new_status: parsed.data.status,
    p_note: parsed.data.note ?? undefined,
  });
  return error ? failure(error, values) : done("Status updated.");
}

export async function setReportHidden(_: FormState, form: FormData): Promise<FormState> {
  const values = { reportId: field(form, "reportId"), hidden: field(form, "hidden"), reason: field(form, "reason") };
  const parsed = z
    .object({ reportId: id, hidden: z.enum(["true", "false"]), reason: optionalText(500) })
    .safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const hide = parsed.data.hidden === "true";
  if (hide && (!parsed.data.reason || parsed.data.reason.length < 5)) {
    return { values, fieldErrors: { reason: ["Give a reason of at least 5 characters."] } };
  }
  await requireStaff(`/staff/reports/${parsed.data.reportId}`);

  const supabase = await createSessionClient();
  const { error } = await supabase.rpc("set_report_hidden", {
    p_report_id: parsed.data.reportId,
    p_hidden: hide,
    p_reason: parsed.data.reason ?? undefined,
  });
  return error ? failure(error, values) : done(hide ? "Report hidden from the public." : "Report is public again.");
}

export async function reviewPhoto(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({ imageId: id, state: z.enum(["approved", "rejected"]) })
    .safeParse({ imageId: field(form, "imageId"), state: field(form, "state") });
  if (!parsed.success) return { error: "That photo could not be found." };
  await requireStaff("/staff/photos");

  const supabase = await createSessionClient();
  const { error } = await supabase.rpc("review_photo", { p_image_id: parsed.data.imageId, p_state: parsed.data.state });
  return error ? failure(error) : done(parsed.data.state === "approved" ? "Photo approved." : "Photo rejected.");
}

export async function resolveFlag(_: FormState, form: FormData): Promise<FormState> {
  const parsed = id.safeParse(field(form, "flagId"));
  if (!parsed.success) return { error: "That flag could not be found." };
  await requireStaff("/staff/flags");

  const supabase = await createSessionClient();
  const { error } = await supabase.rpc("resolve_flag", { p_flag_id: parsed.data });
  return error ? failure(error) : done("Flag resolved.");
}

export async function setUserRole(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({ userId: id, role: z.enum(["none", "moderator", "admin"]) })
    .safeParse({ userId: field(form, "userId"), role: field(form, "role") });
  if (!parsed.success) return { error: "That change is not valid." };
  await requireStaff("/staff/users", { admin: true });

  const supabase = await createSessionClient();
  const { error } = await supabase.rpc("set_user_role", {
    p_user_id: parsed.data.userId,
    p_role: parsed.data.role === "none" ? undefined : parsed.data.role,
  });
  return error ? failure(error) : done("Role updated.");
}

export async function setUserSuspended(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({ userId: id, suspended: z.enum(["true", "false"]) })
    .safeParse({ userId: field(form, "userId"), suspended: field(form, "suspended") });
  if (!parsed.success) return { error: "That change is not valid." };
  await requireStaff("/staff/users", { admin: true });

  const suspend = parsed.data.suspended === "true";
  const supabase = await createSessionClient();
  const { error } = await supabase.rpc("set_user_suspended", { p_user_id: parsed.data.userId, p_suspended: suspend });
  return error ? failure(error) : done(suspend ? "Account suspended." : "Account restored.");
}
