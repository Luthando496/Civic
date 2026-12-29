"use server";

import { revalidatePath } from "next/cache";
import { field, invalid, type FormState } from "@/features/auth/form-state";
import { requireUser } from "@/features/auth/session";
import { createSessionClient } from "@/lib/supabase/server";
import { profileSchema } from "./schema";

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireUser("/account");
  const values = { displayName: field(form, "displayName"), suburb: field(form, "suburb") };
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  // The id comes from the verified session, never from the form. The database
  // also refuses changes to anyone else's row or to protected columns.
  const supabase = await createSessionClient();
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.displayName, suburb: parsed.data.suburb })
    .eq("id", viewer.id);
  if (error) return { values, error: "We could not save your profile. Please try again." };

  revalidatePath("/account");
  return { values, message: "Profile saved." };
}
