/**
 * The report lifecycle. Allowed transitions arrive in Phase 6.
 * In Phase 3 the database gets an enum with exactly these values.
 */
export const REPORT_STATUSES = [
  "submitted",
  "under_review",
  "community_confirmed",
  "acknowledged",
  "in_progress",
  "resolved",
  "rejected",
  "reopened",
] as const;

export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const STATUS_LABELS: Record<ReportStatus, string> = {
  submitted: "Submitted",
  under_review: "Under review",
  community_confirmed: "Community confirmed",
  acknowledged: "Acknowledged",
  in_progress: "In progress",
  resolved: "Resolved",
  rejected: "Rejected",
  reopened: "Reopened",
};

/** Rejected reports are never listed publicly. */
export const PUBLIC_STATUSES: readonly ReportStatus[] = REPORT_STATUSES.filter(
  (status) => status !== "rejected",
);

export function isReportStatus(value: string): value is ReportStatus {
  return (REPORT_STATUSES as readonly string[]).includes(value);
}
