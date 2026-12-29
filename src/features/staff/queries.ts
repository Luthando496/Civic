/**
 * Everything the moderator and administrator screens read.
 *
 * These use the person's own login, so row level security decides what comes
 * back: staff may read every report, photo, flag and profile; administrators
 * also read roles and the audit log. Queries that sign links to private photos
 * use the secret-key client, so they check the staff role first.
 */
import { PHOTO_BUCKET } from "@/features/photos/upload";
import { pageWindow, searchFilter } from "@/features/reports/filters";
import { toTimelineEntry } from "@/features/reports/mappers";
import type { TimelineEntry } from "@/features/reports/types";
import { isReportStatus, type ReportStatus } from "@/features/status/rules";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";
import { parseAnalytics, type Analytics } from "./analytics";
import { parseOverview, type Overview } from "./overview";
import { getStaffRole, type StaffRole } from "./session";

export const STAFF_PAGE_SIZE = 15;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LINK_LIFETIME_SECONDS = 60 * 30;

function check(error: { message: string } | null, what: string) {
  if (error) throw new Error(`Could not load ${what}: ${error.message}`);
}

async function assertStaff() {
  if (!(await getStaffRole())) throw new Error("Staff only.");
}

/** Short-lived links to private photos. Staff only. */
async function signPaths(paths: string[]): Promise<Map<string, string>> {
  await assertStaff();
  const links = new Map<string, string>();
  if (paths.length === 0) return links;
  const { data, error } = await createAdminClient().storage.from(PHOTO_BUCKET).createSignedUrls(paths, LINK_LIFETIME_SECONDS);
  if (error || !data) throw new Error("Could not link photos.");
  for (const entry of data) if (entry.path && entry.signedUrl) links.set(entry.path, entry.signedUrl);
  return links;
}

export async function getOverview(): Promise<Overview> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.rpc("staff_overview");
  check(error, "the overview");
  return parseOverview(data);
}

export async function getAnalytics(): Promise<Analytics> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.rpc("staff_analytics");
  check(error, "the analytics");
  return parseAnalytics(data);
}

export type StaffFilters = { q: string; status: ReportStatus | ""; category: string; page: number };

export type StaffReportRow = {
  id: string;
  code: string;
  title: string;
  status: ReportStatus;
  suburb: string | null;
  categoryName: string;
  confirmationCount: number;
  isHidden: boolean;
  pendingPhotos: number;
  openFlags: number;
  createdAt: string;
};

const ROW_SELECT =
  "id, number, title, status, suburb, confirmation_count, is_hidden, created_at, categories!inner(slug, name), report_images(review_state), report_flags(resolved_at)";

/** Every report, including hidden and rejected ones, newest first. */
export async function listStaffReports(filters: StaffFilters, pageSize = STAFF_PAGE_SIZE) {
  const supabase = await createSessionClient();
  let countQuery = supabase.from("reports").select("id, categories!inner(slug)", { count: "exact", head: true });
  if (filters.q) countQuery = countQuery.or(searchFilter(filters.q));
  if (filters.status) countQuery = countQuery.eq("status", filters.status);
  if (filters.category) countQuery = countQuery.eq("categories.slug", filters.category);
  const counted = await countQuery;
  check(counted.error, "reports");
  const total = counted.count ?? 0;
  const { page, pageCount, from } = pageWindow(total, filters.page, pageSize);
  if (total === 0) return { items: [] as StaffReportRow[], page, pageCount, total };

  let rowQuery = supabase.from("reports").select(ROW_SELECT);
  if (filters.q) rowQuery = rowQuery.or(searchFilter(filters.q));
  if (filters.status) rowQuery = rowQuery.eq("status", filters.status);
  if (filters.category) rowQuery = rowQuery.eq("categories.slug", filters.category);
  const { data, error } = await rowQuery
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, from + pageSize - 1);
  check(error, "reports");

  const items: StaffReportRow[] = (data ?? []).map((row) => ({
    id: row.id,
    code: `CP-${row.number}`,
    title: row.title,
    status: row.status,
    suburb: row.suburb,
    categoryName: row.categories.name,
    confirmationCount: row.confirmation_count,
    isHidden: row.is_hidden,
    pendingPhotos: row.report_images.filter((image) => image.review_state === "pending").length,
    openFlags: row.report_flags.filter((flag) => flag.resolved_at === null).length,
    createdAt: row.created_at,
  }));
  return { items, page, pageCount, total };
}

export type StaffPhoto = {
  id: string;
  reviewState: "pending" | "approved" | "rejected";
  url: string;
  width: number | null;
  height: number | null;
};

export type StaffReportDetail = StaffRow & {
  description: string;
  reporterName: string | null;
  hiddenReason: string | null;
  confirmationCount: number;
  photos: StaffPhoto[];
  flags: { id: string; reason: string; createdAt: string; resolved: boolean }[];
  timeline: TimelineEntry[];
};
type StaffRow = Omit<StaffReportRow, "pendingPhotos" | "openFlags">;

export async function getStaffReport(id: string): Promise<StaffReportDetail | null> {
  if (!UUID.test(id)) return null;
  const supabase = await createSessionClient();

  const { data: report, error } = await supabase
    .from("reports")
    .select(
      "id, number, title, description, status, suburb, confirmation_count, is_hidden, hidden_reason, created_at, reporter_id, categories(name), report_images(id, storage_path, review_state, width, height, position), report_flags(id, reason, created_at, resolved_at)",
    )
    .eq("id", id)
    .maybeSingle();
  check(error, "the report");
  if (!report) return null;

  const [updates, reporter] = await Promise.all([
    supabase.from("report_updates").select("*").eq("report_id", id).order("created_at"),
    report.reporter_id
      ? supabase.from("profiles").select("display_name").eq("id", report.reporter_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  check(updates.error, "the timeline");

  const images = [...report.report_images].sort((a, b) => a.position - b.position);
  const links = await signPaths(images.map((image) => image.storage_path));

  return {
    id: report.id,
    code: `CP-${report.number}`,
    title: report.title,
    description: report.description,
    status: report.status,
    suburb: report.suburb,
    categoryName: report.categories?.name ?? "",
    confirmationCount: report.confirmation_count,
    isHidden: report.is_hidden,
    hiddenReason: report.hidden_reason,
    createdAt: report.created_at,
    reporterName: reporter.data?.display_name ?? null,
    photos: images.map((image) => ({
      id: image.id,
      reviewState: image.review_state,
      url: links.get(image.storage_path) ?? "",
      width: image.width,
      height: image.height,
    })),
    flags: report.report_flags.map((flag) => ({
      id: flag.id,
      reason: flag.reason,
      createdAt: flag.created_at,
      resolved: flag.resolved_at !== null,
    })),
    timeline: (updates.data ?? []).map(toTimelineEntry),
  };
}

export type PendingPhoto = { id: string; url: string; reportId: string; reportCode: string; reportTitle: string; createdAt: string };

export async function getPendingPhotos(limit = 30): Promise<{ photos: PendingPhoto[]; total: number }> {
  const supabase = await createSessionClient();
  const { data, error, count } = await supabase
    .from("report_images")
    .select("id, storage_path, created_at, reports(id, number, title)", { count: "exact" })
    .eq("review_state", "pending")
    .order("created_at", { ascending: true })
    .limit(limit);
  check(error, "photos");
  const rows = data ?? [];
  const links = await signPaths(rows.map((row) => row.storage_path));
  const photos = rows.flatMap((row) =>
    row.reports && links.has(row.storage_path)
      ? [{
          id: row.id,
          url: links.get(row.storage_path)!,
          reportId: row.reports.id,
          reportCode: `CP-${row.reports.number}`,
          reportTitle: row.reports.title,
          createdAt: row.created_at,
        }]
      : [],
  );
  return { photos, total: count ?? photos.length };
}

export type OpenFlag = { id: string; reason: string; createdAt: string; reportId: string; reportCode: string; reportTitle: string; reportHidden: boolean };

export async function getOpenFlags(limit = 50): Promise<OpenFlag[]> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from("report_flags")
    .select("id, reason, created_at, reports(id, number, title, is_hidden)")
    .is("resolved_at", null)
    .order("created_at", { ascending: true })
    .limit(limit);
  check(error, "flags");
  return (data ?? []).flatMap((row) =>
    row.reports
      ? [{
          id: row.id,
          reason: row.reason,
          createdAt: row.created_at,
          reportId: row.reports.id,
          reportCode: `CP-${row.reports.number}`,
          reportTitle: row.reports.title,
          reportHidden: row.reports.is_hidden,
        }]
      : [],
  );
}

export type UserRow = { id: string; displayName: string; suburb: string | null; suspended: boolean; joinedAt: string; role: StaffRole | null };

export async function listUsers(filter: { q: string; page: number }, pageSize = 20) {
  const supabase = await createSessionClient();
  // Escape LIKE wildcards in the typed text.
  const like = filter.q.replace(/[\\%_]/g, "\\$&");
  const matching = (options?: { count: "exact"; head: true }) => {
    const query = supabase.from("profiles").select("id, display_name, suburb, is_suspended, created_at", options);
    return filter.q ? query.ilike("display_name", `%${like}%`) : query;
  };
  const counted = await matching({ count: "exact", head: true });
  check(counted.error, "users");
  const total = counted.count ?? 0;
  const { page, pageCount, from } = pageWindow(total, filter.page, pageSize);
  if (total === 0) return { items: [] as UserRow[], page, pageCount, total };

  const { data, error } = await matching().order("created_at", { ascending: false }).order("id").range(from, from + pageSize - 1);
  check(error, "users");
  const ids = (data ?? []).map((row) => row.id);
  const roles = await supabase.from("user_roles").select("user_id, role").in("user_id", ids);
  check(roles.error, "roles");
  const roleOf = new Map((roles.data ?? []).map((row) => [row.user_id, row.role]));

  const items = (data ?? []).map((row) => ({
    id: row.id,
    displayName: row.display_name,
    suburb: row.suburb,
    suspended: row.is_suspended,
    joinedAt: row.created_at,
    role: roleOf.get(row.id) ?? null,
  }));
  return { items, page, pageCount, total };
}

export type AuditEntry = { id: number; action: string; targetType: string; targetId: string; actor: string; details: unknown; createdAt: string };

export async function getAuditLog(limit = 100): Promise<AuditEntry[]> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.from("audit_log").select("*").order("created_at", { ascending: false }).limit(limit);
  check(error, "the audit log");
  const rows = data ?? [];
  const actorIds = [...new Set(rows.flatMap((row) => (row.actor_id ? [row.actor_id] : [])))];
  const names = new Map<string, string>();
  if (actorIds.length > 0) {
    const profiles = await supabase.from("profiles").select("id, display_name").in("id", actorIds);
    for (const profile of profiles.data ?? []) names.set(profile.id, profile.display_name);
  }
  return rows.map((row) => ({
    id: row.id,
    action: row.action,
    targetType: row.target_type,
    targetId: row.target_id,
    actor: row.actor_id ? (names.get(row.actor_id) ?? "Unknown") : "Removed account",
    details: row.details,
    createdAt: row.created_at,
  }));
}

export function parseStaffFilters(params: Record<string, string | string[] | undefined>): StaffFilters {
  const first = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value) ?? "";
  };
  const status = first("status");
  const page = Number(first("page"));
  return {
    q: first("q").trim().slice(0, 100),
    status: isReportStatus(status) ? status : "",
    category: first("category").slice(0, 60),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}
