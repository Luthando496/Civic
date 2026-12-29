/**
 * The only place pages get report data from.
 *
 * Everything public comes from the `public_*` views, which leave out who wrote
 * a report and hide rejected ones. `connection()` makes pages that use these
 * functions render per request, so they are never frozen at build time.
 */
import { cache } from "react";
import { connection } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { isUuid, PAGE_SIZE, pageWindow, searchFilter, type ReportFilters } from "./filters";
import { toReport, toTimelineEntry } from "./mappers";
import type { Category, Report, ReportDetail } from "./types";

async function db() {
  await connection();
  return createPublicClient();
}

/** Failures go to the error page; never show an empty list as if it were true. */
function check(error: { message: string } | null) {
  if (error) throw new Error(`Could not load reports: ${error.message}`);
}

export async function getCategories(): Promise<Category[]> {
  const supabase = await db();
  const { data, error } = await supabase
    .from("categories")
    .select("slug, name")
    .eq("is_active", true)
    .order("sort_order");
  check(error);
  return data ?? [];
}

export async function getRecentReports(limit: number): Promise<Report[]> {
  const supabase = await db();
  const { data, error } = await supabase
    .from("public_reports")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  check(error);
  return (data ?? []).map(toReport);
}

export async function listReports(filters: ReportFilters) {
  const supabase = await db();

  const matching = (options?: { count: "exact"; head?: boolean }) => {
    let query = supabase.from("public_reports").select("*", options);
    if (filters.q) query = query.or(searchFilter(filters.q));
    if (filters.category) query = query.eq("category_slug", filters.category);
    if (filters.status) query = query.eq("status", filters.status);
    return query;
  };
  const rowsFrom = (from: number) =>
    matching({ count: "exact" })
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE_SIZE - 1);

  // One trip to the database gives the rows and the total together. Only when
  // someone asks for a page past the end (error PGRST103) do we need a second:
  // count, clamp to the last page, and ask again.
  let result = await rowsFrom((filters.page - 1) * PAGE_SIZE);
  if (result.error?.code === "PGRST103") {
    const counted = await matching({ count: "exact", head: true });
    check(counted.error);
    const total = counted.count ?? 0;
    if (total === 0) return { items: [] as Report[], page: 1, pageCount: 1, total: 0 };
    result = await rowsFrom(pageWindow(total, filters.page).from);
  }
  check(result.error);

  const total = result.count ?? 0;
  const { page, pageCount } = pageWindow(total, filters.page);
  return { items: (result.data ?? []).map(toReport), page, pageCount, total };
}

/** Cached per request: the page and its metadata both ask for the report. */
export const getReport = cache(async (id: string): Promise<ReportDetail | null> => {
  // The id comes from the URL; the database rejects anything that is not a uuid.
  if (!isUuid(id)) return null;

  const supabase = await db();
  const [report, updates] = await Promise.all([
    supabase.from("public_reports").select("*").eq("id", id).maybeSingle(),
    supabase.from("public_report_updates").select("*").eq("report_id", id).order("created_at"),
  ]);
  check(report.error);
  check(updates.error);
  if (!report.data) return null;

  return {
    ...toReport(report.data),
    timeline: (updates.data ?? []).map(toTimelineEntry),
  };
});

/** Every public report's id and date, for the sitemap. Newest first, capped. */
export async function listSitemapReports(limit = 5000): Promise<{ id: string; createdAt: string | undefined }[]> {
  await connection();
  const { data, error } = await createPublicClient()
    .from("public_reports")
    .select("id, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load the sitemap: ${error.message}`);
  return (data ?? []).flatMap((r) => (r.id ? [{ id: r.id, createdAt: r.created_at ?? undefined }] : []));
}
