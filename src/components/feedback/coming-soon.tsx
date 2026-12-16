import Link from "next/link";
import { Hammer } from "lucide-react";
import { EmptyState } from "./empty-state";

/** Placeholder for pages that a later phase will build. */
export function ComingSoon({ title, phase }: { title: string; phase: number }) {
  return (
    <div className="mx-auto grid max-w-2xl gap-6 py-6">
      <h1 className="text-4xl font-extrabold">{title}</h1>
      <EmptyState title="Under construction" icon={Hammer}>
        <p>This page is built in Phase {phase} of the project.</p>
        <p className="mt-2">
          <Link href="/reports" className="font-medium text-primary underline underline-offset-4">
            Browse the demo reports meanwhile
          </Link>
        </p>
      </EmptyState>
    </div>
  );
}
