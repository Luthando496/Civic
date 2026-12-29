import type { Metadata } from "next";
import { getAuditLog } from "@/features/staff/queries";
import { requireStaff } from "@/features/staff/session";
import { formatDateTime } from "@/lib/format-date";

export const metadata: Metadata = { title: "Audit log" };

export default async function StaffAuditPage() {
  await requireStaff("/staff/audit", { admin: true });
  const entries = await getAuditLog();

  return (
    <div className="grid gap-5">
      <header>
        <h1 className="text-4xl font-extrabold">Audit log</h1>
        <p className="mt-1 text-sm text-muted-foreground">The latest {entries.length} sensitive actions by staff. Entries cannot be edited or deleted from the app.</p>
      </header>
      {entries.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">Nothing has been recorded yet.</p>
      ) : (
        <ol className="grid gap-2">
          {entries.map((entry) => (
            <li key={entry.id} className="rounded-2xl border bg-card p-3 text-sm">
              <p>
                <strong>{entry.actor}</strong> · {entry.action.replaceAll("_", " ")} · {entry.targetType} <span className="text-muted-foreground">{entry.targetId}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                <time dateTime={entry.createdAt}>{formatDateTime(entry.createdAt)}</time>
                {entry.details && JSON.stringify(entry.details) !== "{}" ? ` · ${JSON.stringify(entry.details)}` : ""}
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
