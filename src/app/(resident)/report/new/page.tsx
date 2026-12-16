import type { Metadata } from "next";
import { ComingSoon } from "@/components/feedback/coming-soon";

export const metadata: Metadata = { title: "Report an issue" };

export default function NewReportPage() {
  return <ComingSoon title="Report an issue" phase={4} />;
}
