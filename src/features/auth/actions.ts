"use server";
// Server Actions are public endpoints: anyone can call them with any data.

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/server";
import { field, invalid, type FormState } from "./form-state";
import { safeNextPath } from "./paths";
import { forgotSchema, loginSchema, registerSchema, resetSchema } from "./schema";
import { requireUser } from "./session";

/** Supabase only redirects to addresses on its allow list. */
async function confirmUrl(next: string) {
  const origin = (await headers()).get("origin") ?? "";
  return `${origin}/auth/confirm?next=${encodeURIComponent(next)}`;
}

const TOO_MANY = "Too many attempts. Please wait a few minutes and try again.";

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const values = { displayName: field(form, "displayName"), email: field(form, "email") };
  const parsed = registerSchema.safeParse({ ...values, password: field(form, "password") });
  if (!parsed.success) return invalid(parsed.error, values);

  const next = safeNextPath(field(form, "next"));
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.displayName },
      emailRedirectTo: await confirmUrl(next),
    },
  });
  if (error) {
    return {
      values,
      error:
        error.status === 429
          ? TOO_MANY
          : "We could not create the account. If you already have one, log in or reset your password.",
    };
  }
  // No session means Supabase wants the email address confirmed first.
  if (!data.session) return { message: "Check your email for a link to finish creating your account." };

  revalidatePath("/", "layout");
  redirect(next);
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const values = { email: field(form, "email") };
  const parsed = loginSchema.safeParse({ ...values, password: field(form, "password") });
  if (!parsed.success) return invalid(parsed.error, values);

  const supabase = await createSessionClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    // Deliberately does not say whether the email address has an account.
    return { values, error: error.status === 429 ? TOO_MANY : "Email or password is incorrect." };
  }

  revalidatePath("/", "layout");
  redirect(safeNextPath(field(form, "next")));
}

export async function logout() {
  const supabase = await createSessionClient();
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/");
}

export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  const values = { email: field(form, "email") };
  const parsed = forgotSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const supabase = await createSessionClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: await confirmUrl("/reset-password"),
  });
  if (error?.status === 429) return { values, error: TOO_MANY };
  if (error) console.error("Password reset email failed:", error.message);

  // Same answer either way, so this form cannot be used to find accounts.
  return { message: "If that address has an account, a reset link is on its way." };
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("/reset-password");
  const parsed = resetSchema.safeParse({
    password: field(form, "password"),
    confirm: field(form, "confirm"),
  });
  if (!parsed.success) return invalid(parsed.error, {});

  const supabase = await createSessionClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return {
      error:
        error.code === "same_password"
          ? "Choose a password you are not already using."
          : "We could not change the password. Request a new reset link and try again.",
    };
  }
  return { message: "Your password has been changed." };
}
