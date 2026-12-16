import type { Metadata } from "next";
import { ComingSoon } from "@/components/feedback/coming-soon";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return <ComingSoon title="Log in" phase={3} />;
}
