import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormCard } from "@/components/forms/form-card";
import { FormNotice } from "@/components/forms/form-notice";
import { LoginForm } from "@/features/auth/components/login-form";
import { safeNextPath } from "@/features/auth/paths";
import { getViewer } from "@/features/auth/session";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  if (await getViewer()) redirect(next);

  return (
    <FormCard title="Log in" intro="You can read reports without an account.">
      {params.error === "link" && (
        <FormNotice error="That email link has expired or was opened in a different browser. Please request a new one." />
      )}
      <LoginForm next={next} />
    </FormCard>
  );
}
