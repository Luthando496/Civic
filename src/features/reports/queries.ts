/**
 * The only place pages get report data from.
 *
 * Today these read demo data. In Phase 3 the function bodies will query
 * Supabase; keeping the names and return types means pages stay the same.
 */
import { PUBLIC_STATUSES } from "@/features/status/rules";
import { DEMO_CATEGORIES, DEMO_REPORTS } from "./demo-data";
import { matchesFilters, paginate, type ReportFilters } from "./filters";
import type { Category, Report, ReportDetail } from "./types";

function publicReports(): ReportDetail[] {
  return DEMO_REPORTS.filter((report) =>
    PUBLIC_STATUSES.includes(report.status),
  ).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getCategories(): Promise<Category[]> {
  return DEMO_CATEGORIES;
}

export async function getRecentReports(limit: number): Promise<Report[]> {
  return publicReports().slice(0, limit);
}

export async function listReports(filters: ReportFilters) {
  const matches = publicReports().filter((report) =>
    matchesFilters(report, filters),
  );
  return paginate<Report>(matches, filters.page);
}

export async function getReport(id: string): Promise<ReportDetail | null> {
  return publicReports().find((report) => report.id === id) ?? null;
}
