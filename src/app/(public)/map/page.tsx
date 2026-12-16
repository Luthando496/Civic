import type { Metadata } from "next";
import { ComingSoon } from "@/components/feedback/coming-soon";

export const metadata: Metadata = { title: "Community map" };

export default function MapPage() {
  return <ComingSoon title="Community map" phase={5} />;
}
