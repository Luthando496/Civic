"use server";

import { redirect } from "next/navigation";
import { field, invalid, type FormState } from "@/features/auth/form-state";
import { requireUser } from "@/features/auth/session";
import { createSessionClient } from "@/lib/supabase/server";
import { createReportSchema } from "./schema";

/** Messages written by `create_report` that are safe and useful to show as they are. */
const SHOWN_AS_IS = ["Daily report limit reached", "Your account is suspended", "The location must be inside"];

export async function createReport(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("/report/new");

  const values = {
    title: field(form, "title"),
    description: field(form, "description"),
    category: field(form, "category"),
    suburb: field(form, "suburb"),
    lat: field(form, "lat"),
    lng: field(form, "lng"),
  };
  const parsed = createReportSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  // The reporter is taken from the session inside the database function, so the
  // form cannot say who is reporting. The function also enforces the daily limit.
  const supabase = await createSessionClient();
  const { data: id, error } = await supabase.rpc("create_report", {
    p_title: parsed.data.title,
    p_description: parsed.data.description,
    p_category_slug: parsed.data.category,
    p_lat: parsed.data.lat,
    p_lng: parsed.data.lng,
    p_suburb: parsed.data.suburb ?? undefined,
  });

  if (error || !id) {
    const friendly = SHOWN_AS_IS.some((start) => error?.message.startsWith(start));
    return {
      values,
      error: friendly && error ? error.message : "We could not save your report. Please try again.",
    };
  }

  redirect(`/reports/${id}?submitted=1`);
}
