/** Turns the database's `staff_overview()` answer into a safe, complete shape. */
import { z } from "zod";
import { REPORT_STATUSES, type ReportStatus } from "@/features/status/rules";

const overviewSchema = z.object({
  total: z.number(),
  by_status: z.record(z.string(), z.number()),
  pending_photos: z.number(),
  open_flags: z.number(),
  last_7_days: z.number(),
  by_category: z.array(z.object({ name: z.string(), count: z.number() })),
  by_area: z.array(z.object({ area: z.string(), count: z.number() })),
});

export type Overview = {
  total: number;
  byStatus: Record<ReportStatus, number>;
  pendingPhotos: number;
  openFlags: number;
  last7Days: number;
  byCategory: { name: string; count: number }[];
  byArea: { area: string; count: number }[];
};

export function parseOverview(json: unknown): Overview {
  const data = overviewSchema.parse(json);
  const byStatus = Object.fromEntries(REPORT_STATUSES.map((s) => [s, data.by_status[s] ?? 0])) as Record<
    ReportStatus,
    number
  >;
  return {
    total: data.total,
    byStatus,
    pendingPhotos: data.pending_photos,
    openFlags: data.open_flags,
    last7Days: data.last_7_days,
    byCategory: data.by_category,
    byArea: data.by_area,
  };
}
