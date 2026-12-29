"use server";

import { redirect } from "next/navigation";
import { field, invalid, type FormState } from "@/features/auth/form-state";
import { requireUser } from "@/features/auth/session";
import { savePhotos } from "@/features/photos/upload";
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

  // The report exists now. Photos are optional extras: if one fails we keep the
  // report and tell the person on the next page. `id` came back from the
  // database for this signed-in user, never from the form.
  const photos = form.getAll("photos").filter((item): item is File => item instanceof File && item.size > 0);
  const { saved, failed } = photos.length > 0 ? await savePhotos(id, photos) : { saved: 0, failed: 0 };

  const params = new URLSearchParams({ submitted: "1" });
  if (saved > 0) params.set("pending", String(saved));
  if (failed > 0) params.set("failed", String(failed));
  redirect(`/reports/${id}?${params}`);
}
