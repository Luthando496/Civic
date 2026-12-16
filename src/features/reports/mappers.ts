/** Turn database rows into the shapes the components use. */
import type { Database } from "@/types/database";
import type { Report, TimelineEntry } from "./types";

type Views = Database["public"]["Views"];
type ReportRow = Views["public_reports"]["Row"];
type UpdateRow = Views["public_report_updates"]["Row"];

const ACTOR_LABELS: Record<Database["public"]["Enums"]["actor_kind"], string> = {
  resident: "Resident",
  moderator: "Moderator",
  admin: "Administrator",
  system: "Automatic",
};

// Postgres cannot promise that view columns are filled in, so the generated
// types allow null everywhere. The underlying table columns are required.
export function toReport(row: ReportRow): Report {
  return {
    id: row.id!,
    code: row.code!,
    title: row.title!,
    description: row.description!,
    category: { slug: row.category_slug!, name: row.category_name! },
    suburb: row.suburb,
    status: row.status!,
    confirmationCount: row.confirmation_count ?? 0,
    photoCount: row.photo_count ?? 0,
    createdAt: row.created_at!,
  };
}

export function toTimelineEntry(row: UpdateRow): TimelineEntry {
  return {
    id: row.id!,
    previousStatus: row.previous_status,
    newStatus: row.new_status!,
    actor: ACTOR_LABELS[row.actor_kind!],
    note: row.note,
    createdAt: row.created_at!,
  };
}
