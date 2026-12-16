import type { ReportStatus } from "@/features/status/rules";

export type Category = {
  slug: string;
  name: string;
};

/** A report as the public may see it: no reporter identity. */
export type Report = {
  id: string;
  code: string; // short reference people can quote, e.g. "CP-2041"
  title: string;
  description: string;
  category: Category;
  suburb: string | null;
  status: ReportStatus;
  confirmationCount: number;
  photoCount: number;
  createdAt: string; // ISO 8601
};

export type TimelineEntry = {
  id: string;
  previousStatus: ReportStatus | null;
  newStatus: ReportStatus;
  actor: string; // "Resident", "Automatic" or a moderator label
  note: string | null;
  createdAt: string;
};

export type ReportDetail = Report & { timeline: TimelineEntry[] };
