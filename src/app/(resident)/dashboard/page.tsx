import type { Metadata } from "next";
import { ComingSoon } from "@/components/feedback/coming-soon";

export const metadata: Metadata = { title: "My dashboard" };

export default function DashboardPage() {
  return <ComingSoon title="My dashboard" phase={7} />;
}
