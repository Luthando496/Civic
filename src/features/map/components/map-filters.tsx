import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { Category } from "@/features/reports/types";
import { PUBLIC_STATUSES, STATUS_LABELS, type ReportStatus } from "@/features/status/rules";

const fieldClass =
  "h-11 w-full rounded-xl border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** A plain GET form: the filters live in the URL, so a map view can be shared. */
export function MapFilters({
  categories,
  category,
  status,
}: {
  categories: Category[];
  category: string;
  status: ReportStatus | "";
}) {
  return (
    <form action="/map" className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
      <label className="grid gap-1 text-sm font-semibold">
        Category
        <select name="category" defaultValue={category} className={`${fieldClass} font-normal`}>
          <option value="">All categories</option>
          {categories.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        Status
        <select name="status" defaultValue={status} className={`${fieldClass} font-normal`}>
          <option value="">All statuses</option>
          {PUBLIC_STATUSES.map((value) => (
            <option key={value} value={value}>
              {STATUS_LABELS[value]}
            </option>
          ))}
        </select>
      </label>
      <Button type="submit" className="h-11 rounded-xl px-5">
        Apply
      </Button>
      <Link href="/map" className="text-sm font-medium underline underline-offset-4">
        Clear
      </Link>
    </form>
  );
}
