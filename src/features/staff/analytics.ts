/** Turns the database's `staff_analytics()` answer into a safe, complete shape. */
import { z } from "zod";
import { STATUS_LABELS, isReportStatus, type ReportStatus } from "@/features/status/rules";

const analyticsSchema = z.object({
  total: z.number(),
  unresolved: z.number(),
  weekly: z.array(z.object({ week: z.string(), count: z.number() })),
  by_category: z.array(z.object({ name: z.string(), total: z.number(), unresolved: z.number() })),
  by_area: z.array(z.object({ area: z.string(), count: z.number() })),
  by_status: z.array(z.object({ status: z.string(), count: z.number() })),
  unresolved_age: z.object({
    under_7_days: z.number(),
    days_7_to_30: z.number(),
    days_30_to_90: z.number(),
    over_90_days: z.number(),
  }),
  recurring: z.array(z.object({ category: z.string(), area: z.string(), count: z.number(), unresolved: z.number() })),
  median_days_to_resolve: z.number().nullable(),
  resolved_count: z.number(),
});

export type Analytics = {
  total: number;
  unresolved: number;
  weekly: { week: string; count: number }[];
  byCategory: { name: string; total: number; unresolved: number }[];
  byArea: { area: string; count: number }[];
  byStatus: { status: ReportStatus; label: string; count: number }[];
  unresolvedAge: { label: string; count: number }[];
  recurring: { category: string; area: string; count: number; unresolved: number }[];
  medianDaysToResolve: number | null;
  resolvedCount: number;
};

export function parseAnalytics(json: unknown): Analytics {
  const d = analyticsSchema.parse(json);
  return {
    total: d.total,
    unresolved: d.unresolved,
    weekly: d.weekly,
    byCategory: d.by_category,
    byArea: d.by_area,
    byStatus: d.by_status
      .filter((s): s is { status: ReportStatus; count: number } => isReportStatus(s.status))
      .map((s) => ({ ...s, label: STATUS_LABELS[s.status] })),
    unresolvedAge: [
      { label: "Under 7 days", count: d.unresolved_age.under_7_days },
      { label: "7 to 30 days", count: d.unresolved_age.days_7_to_30 },
      { label: "30 to 90 days", count: d.unresolved_age.days_30_to_90 },
      { label: "Over 90 days", count: d.unresolved_age.over_90_days },
    ],
    recurring: d.recurring,
    medianDaysToResolve: d.median_days_to_resolve,
    resolvedCount: d.resolved_count,
  };
}
