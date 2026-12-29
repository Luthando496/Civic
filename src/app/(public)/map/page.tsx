import type { Metadata } from "next";
import Link from "next/link";
import { MapFilters } from "@/features/map/components/map-filters";
import { MapLegend } from "@/features/map/components/map-legend";
import { ReportMap } from "@/features/map/components/report-map";
import { getMapPins, MAX_PINS } from "@/features/map/queries";
import { parseReportFilters } from "@/features/reports/filters";
import { getCategories } from "@/features/reports/queries";

export const metadata: Metadata = {
  title: "Community map",
  description: "Public service problems reported by residents, shown on a map.",
};

export default async function MapPage({ searchParams }: PageProps<"/map">) {
  const filters = parseReportFilters(await searchParams);
  const [categories, { pins, total }] = await Promise.all([getCategories(), getMapPins(filters)]);

  const listParams = new URLSearchParams();
  if (filters.category) listParams.set("category", filters.category);
  if (filters.status) listParams.set("status", filters.status);
  const listHref = listParams.size ? `/reports?${listParams}` : "/reports";

  return (
    <div className="grid gap-5">
      <header className="grid gap-1">
        <h1 className="text-4xl font-extrabold">Community map</h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          Problems reported by residents. Pins show the place the reporter chose. CivicPulse is
          independent, so these reports have not been sent to a municipality.
        </p>
      </header>

      <MapFilters categories={categories} category={filters.category} status={filters.status} />

      <p role="status" className="text-sm text-muted-foreground">
        {total === 0
          ? "No reports match these filters."
          : `Showing ${pins.length} ${pins.length === 1 ? "report" : "reports"} on the map.`}{" "}
        {total > MAX_PINS && `Only the newest ${MAX_PINS} are drawn; narrow the filters to see others. `}
        <Link href={listHref} className="font-medium underline underline-offset-4">
          View these as a list
        </Link>
      </p>

      <ReportMap pins={pins} />
      <MapLegend />
    </div>
  );
}
