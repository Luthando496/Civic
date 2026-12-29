"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/features/auth/form-state";
import { requireUser } from "@/features/auth/session";
import { createSessionClient } from "@/lib/supabase/server";

const reportIdSchema = z.uuid();

/** Messages from the database rules that are safe and useful to show as they are. */
const SHOWN_AS_IS = [
  "You cannot confirm your own report",
  "Daily confirmation limit reached",
  "This report is not available for confirmation",
  "Your account is suspended",
];

function readReportId(form: FormData) {
  const parsed = reportIdSchema.safeParse(form.get("reportId"));
  return parsed.success ? parsed.data : null;
}

/** "I see this too". The database also stops confirming your own report, and limits how many you can make a day. */
export async function confirmReport(_: FormState, form: FormData): Promise<FormState> {
  const reportId = readReportId(form);
  if (!reportId) return { error: "That report could not be found." };
  const viewer = await requireUser(`/reports/${reportId}`);

  // The person is taken from the verified session, never from the form.
  const supabase = await createSessionClient();
  const { error } = await supabase.from("report_confirmations").insert({ report_id: reportId, user_id: viewer.id });

  // 23505 = already confirmed (for example a double click): that is fine.
  if (error && error.code !== "23505") {
    const friendly = SHOWN_AS_IS.some((start) => error.message.startsWith(start));
    return { error: friendly ? error.message : "We could not save your confirmation. Please try again." };
  }
  revalidatePath(`/reports/${reportId}`);
  return {};
}

/** Take your confirmation back. You can only remove your own. */
export async function withdrawConfirmation(_: FormState, form: FormData): Promise<FormState> {
  const reportId = readReportId(form);
  if (!reportId) return { error: "That report could not be found." };
  const viewer = await requireUser(`/reports/${reportId}`);

  const supabase = await createSessionClient();
  const { error } = await supabase
    .from("report_confirmations")
    .delete()
    .eq("report_id", reportId)
    .eq("user_id", viewer.id);
  if (error) return { error: "We could not remove your confirmation. Please try again." };

  revalidatePath(`/reports/${reportId}`);
  return {};
}
