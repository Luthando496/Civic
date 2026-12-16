/** Pure functions: turn URL query parameters into safe filters and apply them. */
import { isReportStatus, type ReportStatus } from "@/features/status/rules";
import type { Report } from "./types";

export const PAGE_SIZE = 6;

export type ReportFilters = {
  q: string;
  category: string;
  status: ReportStatus | "";
  page: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

/** URL values are user input, so anything unexpected falls back to a default. */
export function parseReportFilters(params: SearchParams): ReportFilters {
  const first = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value) ?? "";
  };
  const status = first("status");
  const page = Number(first("page"));

  return {
    q: first("q").trim().slice(0, 100),
    category: first("category"),
    status: isReportStatus(status) ? status : "",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function matchesFilters(report: Report, filters: ReportFilters): boolean {
  const text = `${report.title} ${report.suburb ?? ""}`.toLowerCase();
  return (
    (!filters.q || text.includes(filters.q.toLowerCase())) &&
    (!filters.category || report.category.slug === filters.category) &&
    (!filters.status || report.status === filters.status)
  );
}

export function paginate<T>(items: T[], page: number, pageSize = PAGE_SIZE) {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, pageCount);
  const start = (current - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page: current,
    pageCount,
    total: items.length,
  };
}
