import type { Metadata } from "next";
import { ComingSoon } from "@/components/feedback/coming-soon";
import { requireUser } from "@/features/auth/session";

export const metadata: Metadata = { title: "Report an issue" };

export default async function NewReportPage() {
  await requireUser("/report/new");
  return <ComingSoon title="Report an issue" phase={4} />;
}
