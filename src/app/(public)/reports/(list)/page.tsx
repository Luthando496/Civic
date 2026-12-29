import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { CategoryChips } from "@/features/reports/components/category-chips";
import { ReportCard } from "@/features/reports/components/report-card";
import { ReportFiltersForm } from "@/features/reports/components/report-filters";
import { parseReportFilters, type ReportFilters } from "@/features/reports/filters";
import { getCategories, listReports } from "@/features/reports/queries";
import { MapTeaser } from "@/features/map/components/map-teaser";

export const metadata: Metadata = { title: "Reports" };

function pageHref(filters: ReportFilters, page: number) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  if (filters.status) params.set("status", filters.status);
  params.set("page", String(page));
  return `/reports?${params}`;
}

const pagerClass =
  "grid size-10 place-items-center rounded-xl border bg-card hover:bg-secondary";

export default async function ReportsPage({ searchParams }: PageProps<"/reports">) {
  const filters = parseReportFilters(await searchParams);
  const [categories, result] = await Promise.all([
    getCategories(),
    listReports(filters),
  ]);

  // The map understands category and status, so carry them over.
  const mapParams = new URLSearchParams();
  if (filters.category) mapParams.set("category", filters.category);
  if (filters.status) mapParams.set("status", filters.status);
  const mapHref = mapParams.size ? `/map?${mapParams}` : "/map";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,30rem)_1fr] lg:items-start">
      <div className="grid gap-5">
        <div>
          <h1 className="text-4xl font-extrabold">Community reports</h1>
          <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
            <strong className="text-foreground">{result.total}</strong>{" "}
            {result.total === 1 ? "report" : "reports"} in view
          </p>
        </div>

        {/* The key resets the fields when the URL filters change. */}
        <ReportFiltersForm key={JSON.stringify(filters)} filters={filters} />
        <CategoryChips filters={filters} categories={categories} />

        {result.items.length === 0 ? (
          <EmptyState title="No reports match" icon={SearchX}>
            Try a different search, or clear the filters.
          </EmptyState>
        ) : (
          <ul className="grid gap-3">
            {result.items.map((report) => (
              <li key={report.id}>
                <ReportCard report={report} />
              </li>
            ))}
          </ul>
        )}

        {result.pageCount > 1 && (
          <nav aria-label="Pages" className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              Page {result.page} of {result.pageCount}
            </span>
            <div className="flex gap-2">
              {result.page > 1 && (
                <Link href={pageHref(filters, result.page - 1)} className={pagerClass} aria-label="Previous page">
                  <ChevronLeft aria-hidden className="size-5" />
                </Link>
              )}
              {result.page < result.pageCount && (
                <Link href={pageHref(filters, result.page + 1)} className={pagerClass} aria-label="Next page">
                  <ChevronRight aria-hidden className="size-5" />
                </Link>
              )}
            </div>
          </nav>
        )}
      </div>

      {/* Hidden on small screens: the list is the main experience there. */}
      <div className="sticky top-24 hidden h-[calc(100dvh-8rem)] lg:block">
        <MapTeaser href={mapHref} />
      </div>
    </div>
  );
}
