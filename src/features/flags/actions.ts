"use server";

import { z } from "zod";
import { field, invalid, type FormState } from "@/features/auth/form-state";
import { requireUser } from "@/features/auth/session";
import { createSessionClient } from "@/lib/supabase/server";

const flagSchema = z.object({
  reportId: z.uuid(),
  reason: z.string().trim().min(5, "Please give a reason of at least 5 characters.").max(500, "Use at most 500 characters."),
});

/**
 * A resident tells moderators a report may break the guidelines. The database
 * checks the report is visible, the account is not suspended, and that each
 * person flags a report only once.
 */
export async function flagReport(_: FormState, form: FormData): Promise<FormState> {
  const values = { reportId: field(form, "reportId"), reason: field(form, "reason") };
  const parsed = flagSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const viewer = await requireUser(`/reports/${parsed.data.reportId}`);

  const supabase = await createSessionClient();
  const { error } = await supabase
    .from("report_flags")
    .insert({ report_id: parsed.data.reportId, flagged_by: viewer.id, reason: parsed.data.reason });

  if (error?.code === "23505") return { message: "You have already flagged this report. A moderator will look at it." };
  if (error?.message.startsWith("Daily flag limit reached")) return { values, error: error.message };
  if (error) return { values, error: "We could not send your flag. Please try again." };
  return { message: "Thank you. A moderator will look at this report." };
}
