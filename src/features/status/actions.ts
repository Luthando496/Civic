"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { field, invalid, type FormState } from "@/features/auth/form-state";
import { requireUser } from "@/features/auth/session";
import { createSessionClient } from "@/lib/supabase/server";

const reopenSchema = z.object({
  reportId: z.uuid(),
  note: z.string().trim().max(500, "Use at most 500 characters.").transform((v) => (v === "" ? null : v)),
});

const SHOWN_AS_IS = [
  "This report can no longer be reopened",
  "That status change is not allowed",
  "You are not allowed to change this report",
  "Your account is suspended",
];

/**
 * The reporter says a resolved problem is back. Who may do this, when (inside
 * the reopen window) and from which status are all decided by the database
 * function `change_report_status`; this only passes the request along.
 */
export async function reopenReport(_: FormState, form: FormData): Promise<FormState> {
  const values = { reportId: field(form, "reportId"), note: field(form, "note") };
  const parsed = reopenSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  await requireUser(`/reports/${parsed.data.reportId}`);

  const supabase = await createSessionClient();
  const { error } = await supabase.rpc("change_report_status", {
    p_report_id: parsed.data.reportId,
    p_new_status: "reopened",
    p_note: parsed.data.note ?? undefined,
  });
  if (error) {
    const friendly = SHOWN_AS_IS.some((start) => error.message.startsWith(start));
    return { values, error: friendly ? error.message : "We could not reopen this report. Please try again." };
  }

  revalidatePath(`/reports/${parsed.data.reportId}`);
  return { message: "Report reopened." };
}
