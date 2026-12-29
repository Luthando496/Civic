import type { Metadata } from "next";
import { ComingSoon } from "@/components/feedback/coming-soon";
import { requireUser } from "@/features/auth/session";

export const metadata: Metadata = { title: "My dashboard" };

export default async function DashboardPage() {
  await requireUser("/dashboard");
  return <ComingSoon title="My dashboard" phase={7} />;
}
