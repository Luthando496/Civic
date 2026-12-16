import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PUBLIC_STATUSES, STATUS_LABELS } from "@/features/status/rules";
import type { ReportFilters } from "../filters";

const fieldClass =
  "h-11 w-full rounded-xl border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * A plain GET form: submitting puts the filters in the URL, so results are
 * shareable and the form works without any client-side JavaScript.
 * The category is kept as a hidden field because the chips control it.
 */
export function ReportFiltersForm({ filters }: { filters: ReportFilters }) {
  return (
    <form action="/reports" className="grid gap-3">
      {filters.category && (
        <input type="hidden" name="category" value={filters.category} />
      )}
      <label className="relative block">
        <span className="sr-only">Search title or suburb</span>
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          name="q"
          maxLength={100}
          placeholder="Search title or suburb"
          defaultValue={filters.q}
          className={`${fieldClass} pl-9`}
        />
      </label>
      <div className="flex items-center gap-3">
        <label className="flex flex-1 items-center gap-2 text-sm font-medium">
          Status
          <select name="status" defaultValue={filters.status} className={fieldClass}>
            <option value="">All statuses</option>
            {PUBLIC_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" className="h-11 rounded-xl px-5">
          Apply
        </Button>
        <Link href="/reports" className="text-sm font-medium underline underline-offset-4">
          Clear
        </Link>
      </div>
    </form>
  );
}
