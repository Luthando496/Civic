import type { Metadata } from "next";
import { FormCard } from "@/components/forms/form-card";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <FormCard title="Forgot password" intro="We will email you a link. Open it in this same browser.">
      <ForgotPasswordForm />
    </FormCard>
  );
}
