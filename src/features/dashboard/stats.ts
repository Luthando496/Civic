/** Pure counting for the resident dashboard, so it is easy to test. */
import type { ReportStatus } from "@/features/status/rules";

export type StatsRow = { status: ReportStatus; confirmationCount: number };

export type DashboardStats = {
  total: number;
  /** Waiting for a moderator or for action. */
  open: number;
  inProgress: number;
  resolved: number;
  rejected: number;
  /** Confirmations other residents gave to this person's reports. */
  confirmationsReceived: number;
};

export function summarise(rows: StatsRow[]): DashboardStats {
  const stats: DashboardStats = {
    total: rows.length,
    open: 0,
    inProgress: 0,
    resolved: 0,
    rejected: 0,
    confirmationsReceived: 0,
  };
  for (const row of rows) {
    stats.confirmationsReceived += row.confirmationCount;
    switch (row.status) {
      case "acknowledged":
      case "in_progress":
        stats.inProgress += 1;
        break;
      case "resolved":
        stats.resolved += 1;
        break;
      case "rejected":
        stats.rejected += 1;
        break;
      default:
        stats.open += 1;
    }
  }
  return stats;
}
