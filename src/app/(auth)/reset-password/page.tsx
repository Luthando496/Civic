import type { Metadata } from "next";
import { FormCard } from "@/components/forms/form-card";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { requireUser } from "@/features/auth/session";

export const metadata: Metadata = { title: "Change password" };

export default async function ResetPasswordPage() {
  await requireUser("/reset-password");

  return (
    <FormCard title="Change password">
      <ResetPasswordForm />
    </FormCard>
  );
}
