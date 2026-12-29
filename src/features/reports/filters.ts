/** Pure functions: turn URL query parameters into safe filters. */
import { isReportStatus, type ReportStatus } from "@/features/status/rules";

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

/**
 * Search title or suburb. The text is typed by a visitor and goes into a
 * PostgREST filter string, so it is escaped twice: LIKE wildcards first, then
 * the quoting that stops commas and brackets from adding extra conditions.
 */
export function searchFilter(q: string): string {
  // PostgREST reads "*" as a wildcard and offers no escape, so drop it.
  const like = q.replace(/\*/g, "").replace(/[\\%_]/g, "\\$&");
  const quoted = '"%' + like.replace(/[\\"]/g, "\\$&") + '%"';
  return "title.ilike." + quoted + ",suburb.ilike." + quoted;
}

/** Clamp the requested page to what exists and say which row it starts at. */
export function pageWindow(total: number, page: number, pageSize = PAGE_SIZE) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, pageCount);
  return { page: current, pageCount, from: (current - 1) * pageSize };
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ids come from the URL. The database rejects a non-uuid with an error, so check first and show "not found" instead. */
export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}
