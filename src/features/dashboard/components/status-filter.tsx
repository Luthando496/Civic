import Link from "next/link";
import { Button } from "@/components/ui/button";
import { REPORT_STATUSES, STATUS_LABELS, type ReportStatus } from "@/features/status/rules";

/** A plain GET form, so the filter lives in the URL and works without JavaScript. */
export function StatusFilter({ status }: { status: ReportStatus | "" }) {
  return (
    <form action="/dashboard" className="flex flex-wrap items-end gap-3">
      <label className="grid gap-1 text-sm font-semibold">
        Show
        <select
          name="status"
          defaultValue={status}
          className="h-11 rounded-xl border bg-card px-3 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">All my reports</option>
          {REPORT_STATUSES.map((value) => (
            <option key={value} value={value}>
              {STATUS_LABELS[value]}
            </option>
          ))}
        </select>
      </label>
      <Button type="submit" className="h-11 rounded-xl px-5">
        Apply
      </Button>
      <Link href="/dashboard" className="pb-3 text-sm font-medium underline underline-offset-4">
        Clear
      </Link>
    </form>
  );
}
