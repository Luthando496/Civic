/**
 * Everything the resident dashboard reads. It uses the person's own login, so
 * row level security applies. Staff can read every report with that login, so
 * each query also filters on the person's id explicitly: a moderator opening
 * this page sees their own reports, not everyone's.
 */
import { isReportStatus, type ReportStatus } from "@/features/status/rules";
import { pageWindow } from "@/features/reports/filters";
import { toReport } from "@/features/reports/mappers";
import type { Report } from "@/features/reports/types";
import { createSessionClient } from "@/lib/supabase/server";
import { summarise, type DashboardStats } from "./stats";

export const DASHBOARD_PAGE_SIZE = 10;

export type PhotoCounts = { pending: number; approved: number; rejected: number };

export type MyReport = {
  id: string;
  code: string;
  title: string;
  status: ReportStatus;
  suburb: string | null;
  categoryName: string;
  categorySlug: string;
  confirmationCount: number;
  createdAt: string;
  isHidden: boolean;
  hiddenReason: string | null;
  photos: PhotoCounts;
  /** The moderator's reason, shown only for rejected reports. */
  rejectionNote: string | null;
};

function check(error: { message: string } | null) {
  if (error) throw new Error(`Could not load your dashboard: ${error.message}`);
}

export async function getMyStats(userId: string): Promise<DashboardStats> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from("reports")
    .select("status, confirmation_count")
    .eq("reporter_id", userId)
    .limit(1000);
  check(error);
  return summarise((data ?? []).map((row) => ({ status: row.status, confirmationCount: row.confirmation_count })));
}

export async function getMyReports(userId: string, filter: { status: string; page: number }) {
  const supabase = await createSessionClient();
  const status = isReportStatus(filter.status) ? filter.status : null;

  const matching = (options?: { count: "exact"; head: true }) => {
    let query = supabase.from("reports").select("id", options).eq("reporter_id", userId);
    if (status) query = query.eq("status", status);
    return query;
  };
  const counted = await matching({ count: "exact", head: true });
  check(counted.error);
  const total = counted.count ?? 0;
  const { page, pageCount, from } = pageWindow(total, filter.page, DASHBOARD_PAGE_SIZE);
  if (total === 0) return { items: [] as MyReport[], page, pageCount, total };

  let query = supabase
    .from("reports")
    .select(
      "id, number, title, status, suburb, confirmation_count, created_at, is_hidden, hidden_reason, categories(slug, name), report_images(review_state)",
    )
    .eq("reporter_id", userId);
  if (status) query = query.eq("status", status);
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, from + DASHBOARD_PAGE_SIZE - 1);
  check(error);
  const rows = data ?? [];

  // For rejected reports, the latest note a moderator wrote when rejecting.
  const rejectedIds = rows.filter((row) => row.status === "rejected").map((row) => row.id);
  const notes = new Map<string, string>();
  if (rejectedIds.length > 0) {
    const updates = await supabase
      .from("report_updates")
      .select("report_id, note, created_at")
      .in("report_id", rejectedIds)
      .eq("new_status", "rejected")
      .not("note", "is", null)
      .order("created_at", { ascending: true });
    check(updates.error);
    for (const update of updates.data ?? []) if (update.note) notes.set(update.report_id, update.note);
  }

  const items: MyReport[] = rows.map((row) => {
    const photos: PhotoCounts = { pending: 0, approved: 0, rejected: 0 };
    for (const image of row.report_images) photos[image.review_state] += 1;
    return {
      id: row.id,
      code: `CP-${row.number}`,
      title: row.title,
      status: row.status,
      suburb: row.suburb,
      categoryName: row.categories?.name ?? "",
      categorySlug: row.categories?.slug ?? "",
      confirmationCount: row.confirmation_count,
      createdAt: row.created_at,
      isHidden: row.is_hidden,
      hiddenReason: row.hidden_reason,
      photos,
      rejectionNote: notes.get(row.id) ?? null,
    };
  });
  return { items, page, pageCount, total };
}

/** The reports this person said "I see this too" to, newest confirmation first. Only public ones are shown. */
export async function getMyConfirmed(userId: string, limit = 5): Promise<Report[]> {
  const supabase = await createSessionClient();
  const confirmations = await supabase
    .from("report_confirmations")
    .select("report_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  check(confirmations.error);
  const ids = (confirmations.data ?? []).map((row) => row.report_id);
  if (ids.length === 0) return [];

  const reports = await supabase.from("public_reports").select("*").in("id", ids);
  check(reports.error);
  const byId = new Map((reports.data ?? []).map((row) => [row.id, toReport(row)]));
  return ids.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
}
