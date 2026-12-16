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
import { PAGE_SIZE, pageWindow, searchFilter, type ReportFilters } from "./filters";
import { toReport, toTimelineEntry } from "./mappers";
import type { Category, Report, ReportDetail } from "./types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

  const matching = (options?: { count: "exact"; head: true }) => {
    let query = supabase.from("public_reports").select("*", options);
    if (filters.q) query = query.or(searchFilter(filters.q));
    if (filters.category) query = query.eq("category_slug", filters.category);
    if (filters.status) query = query.eq("status", filters.status);
    return query;
  };

  // Count first: asking for rows past the end is an error, so clamp the page.
  const counted = await matching({ count: "exact", head: true });
  check(counted.error);
  const total = counted.count ?? 0;
  const { page, pageCount, from } = pageWindow(total, filters.page);

  let items: Report[] = [];
  if (total > 0) {
    const { data, error } = await matching()
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    check(error);
    items = (data ?? []).map(toReport);
  }

  return { items, page, pageCount, total };
}

/** Cached per request: the page and its metadata both ask for the report. */
export const getReport = cache(async (id: string): Promise<ReportDetail | null> => {
  // The id comes from the URL; the database rejects anything that is not a uuid.
  if (!UUID.test(id)) return null;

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
