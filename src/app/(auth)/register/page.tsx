import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormCard } from "@/components/forms/form-card";
import { RegisterForm } from "@/features/auth/components/register-form";
import { safeNextPath } from "@/features/auth/paths";
import { getViewer } from "@/features/auth/session";

export const metadata: Metadata = { title: "Create an account" };

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const next = safeNextPath((await searchParams).next);
  if (await getViewer()) redirect(next);

  return (
    <FormCard title="Create an account" intro="Needed to report problems and confirm other people's reports.">
      <RegisterForm next={next} />
    </FormCard>
  );
}
