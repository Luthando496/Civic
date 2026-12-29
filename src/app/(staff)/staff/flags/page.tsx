import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/features/staff/components/action-button";
import { resolveFlag } from "@/features/staff/actions";
import { getOpenFlags } from "@/features/staff/queries";
import { requireStaff } from "@/features/staff/session";
import { formatDateTime } from "@/lib/format-date";

export const metadata: Metadata = { title: "Flags" };

export default async function StaffFlagsPage() {
  await requireStaff("/staff/flags");
  const flags = await getOpenFlags();

  return (
    <div className="grid gap-5">
      <header>
        <h1 className="text-4xl font-extrabold">Flags from residents</h1>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          Residents flag reports they think break the guidelines. Open the report to hide it or change its status, then mark the flag resolved.
        </p>
      </header>

      {flags.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">No open flags.</p>
      ) : (
        <ul className="grid gap-3">
          {flags.map((flag) => (
            <li key={flag.id} className="grid gap-2 rounded-2xl border bg-card p-4 sm:grid-cols-[1fr_auto] sm:items-center">
              <div className="grid gap-1 text-sm">
                <Link href={`/staff/reports/${flag.reportId}`} className="font-semibold underline underline-offset-4">
                  {flag.reportCode}: {flag.reportTitle}
                </Link>
                <p>&ldquo;{flag.reason}&rdquo;</p>
                <p className="text-xs text-muted-foreground">
                  Flagged {formatDateTime(flag.createdAt)}{flag.reportHidden ? " · report is hidden" : ""}
                </p>
              </div>
              <ActionButton action={resolveFlag} fields={{ flagId: flag.id }} label="Mark resolved" pendingLabel="Saving…" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
