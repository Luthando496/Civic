import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";

export default function NotFound() {
  return (
    <EmptyState title="Page not found">
      <p>
        That page or report does not exist.{" "}
        <Link href="/reports" className="underline underline-offset-4">
          Browse reports
        </Link>
      </p>
    </EmptyState>
  );
}
