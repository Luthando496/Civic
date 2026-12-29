import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCategories } from "@/features/reports/queries";
import { StaffReportRowItem } from "@/features/staff/components/staff-report-row";
import { listStaffReports, parseStaffFilters } from "@/features/staff/queries";
import { requireStaff } from "@/features/staff/session";
import { REPORT_STATUSES, STATUS_LABELS } from "@/features/status/rules";

export const metadata: Metadata = { title: "Moderate reports" };
const field = "h-11 w-full rounded-xl border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";
const pager = "grid size-10 place-items-center rounded-xl border bg-card hover:bg-secondary";

export default async function StaffReportsPage({ searchParams }: PageProps<"/staff/reports">) {
  await requireStaff("/staff/reports");
  const filters = parseStaffFilters(await searchParams);
  const [categories, result] = await Promise.all([getCategories(), listStaffReports(filters)]);

  const href = (page: number) => {
    const params = new URLSearchParams({ page: String(page) });
    if (filters.q) params.set("q", filters.q);
    if (filters.status) params.set("status", filters.status);
    if (filters.category) params.set("category", filters.category);
    return `/staff/reports?${params}`;
  };

  return (
    <div className="grid gap-5">
      <header>
        <h1 className="text-4xl font-extrabold">Reports</h1>
        <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
          {result.total} {result.total === 1 ? "report" : "reports"}, including hidden and rejected ones.
        </p>
      </header>

      <form action="/staff/reports" className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_auto_auto] sm:items-end">
        <label className="grid gap-1 text-sm font-semibold">
          Search title or suburb
          <input type="search" name="q" maxLength={100} defaultValue={filters.q} className={`${field} font-normal`} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Status
          <select name="status" defaultValue={filters.status} className={`${field} font-normal`}>
            <option value="">All statuses</option>
            {REPORT_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Category
          <select name="category" defaultValue={filters.category} className={`${field} font-normal`}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </label>
        <Button type="submit" className="h-11 rounded-xl px-5">Apply</Button>
        <Link href="/staff/reports" className="pb-3 text-sm font-medium underline underline-offset-4">Clear</Link>
      </form>

      {result.items.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">No reports match these filters.</p>
      ) : (
        <ul className="grid gap-2">
          {result.items.map((report) => <li key={report.id}><StaffReportRowItem report={report} /></li>)}
        </ul>
      )}

      {result.pageCount > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Page {result.page} of {result.pageCount}</span>
          <div className="flex gap-2">
            {result.page > 1 && <Link href={href(result.page - 1)} className={pager} aria-label="Previous page"><ChevronLeft aria-hidden className="size-5" /></Link>}
            {result.page < result.pageCount && <Link href={href(result.page + 1)} className={pager} aria-label="Next page"><ChevronRight aria-hidden className="size-5" /></Link>}
          </div>
        </nav>
      )}
    </div>
  );
}
