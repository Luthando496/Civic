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

/**
 * What each status means, in plain words. CivicPulse is independent, so none of
 * these claims that a municipality has acted: "acknowledged" and "in progress"
 * are notes a moderator recorded, with their source written in the timeline.
 */
export const STATUS_MEANINGS: Record<ReportStatus, string> = {
  submitted: "A resident sent this in. A moderator has not looked at it yet.",
  under_review: "A moderator is checking the report.",
  community_confirmed: "Several other residents say they see the same problem. This is community evidence, not official verification.",
  acknowledged: "A moderator recorded that someone responsible has acknowledged the problem. The timeline note says where this came from.",
  in_progress: "A moderator recorded that work on the problem has started. The timeline note says where this came from.",
  resolved: "The problem has been marked as fixed. The reporter can reopen it if it is not.",
  rejected: "A moderator decided this report does not meet the guidelines.",
  reopened: "The reporter says the problem is back or was not fixed.",
};

/**
 * The status changes a moderator may make. This mirrors `status_transition_allowed`
 * in the database, which is the real rule; this copy only decides which choices
 * the form offers. If the two ever disagree, the database refuses.
 */
export const STAFF_TRANSITIONS: Record<ReportStatus, readonly ReportStatus[]> = {
  submitted: ["under_review", "rejected"],
  under_review: ["acknowledged", "rejected"],
  community_confirmed: ["acknowledged", "rejected"],
  acknowledged: ["in_progress", "resolved"],
  in_progress: ["resolved"],
  resolved: ["reopened"],
  reopened: ["under_review", "in_progress", "resolved"],
  rejected: ["under_review"],
};

/** These need a note that says where the information came from. */
export const NOTE_REQUIRED: readonly ReportStatus[] = ["acknowledged", "rejected"];
