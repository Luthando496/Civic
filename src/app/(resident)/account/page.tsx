import type { Metadata } from "next";
import Link from "next/link";
import { FormCard } from "@/components/forms/form-card";
import { Button } from "@/components/ui/button";
import { logout } from "@/features/auth/actions";
import { requireUser } from "@/features/auth/session";
import { ProfileForm } from "@/features/profile/components/profile-form";
import { getProfile } from "@/features/profile/queries";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const viewer = await requireUser("/account");
  const profile = await getProfile(viewer.id);

  return (
    <FormCard title="My account" intro={`Signed in as ${viewer.email}`}>
      <ProfileForm profile={profile} />
      <Link href="/reset-password" className="text-sm underline underline-offset-4">
        Change password
      </Link>
      <form action={logout} className="grid">
        <Button type="submit" variant="outline" className="h-11 rounded-xl">
          Log out
        </Button>
      </form>
    </FormCard>
  );
}
