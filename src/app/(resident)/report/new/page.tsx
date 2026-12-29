import type { Metadata } from "next";
import { FormCard } from "@/components/forms/form-card";
import { requireUser } from "@/features/auth/session";
import { getProfile } from "@/features/profile/queries";
import { ReportForm } from "@/features/reports/components/report-form";
import { getCategories } from "@/features/reports/queries";

export const metadata: Metadata = { title: "Report an issue" };

export default async function NewReportPage() {
  const viewer = await requireUser("/report/new");
  const [categories, profile] = await Promise.all([getCategories(), getProfile(viewer.id)]);

  return (
    <FormCard
      wide
      title="Report an issue"
      intro="Tell the community about a local service problem. CivicPulse is independent: your report is published here and is not sent to any municipality."
    >
      <ReportForm categories={categories} defaultSuburb={profile.suburb} />
    </FormCard>
  );
}
