/**
 * DEMO DATA - every report, place and date here is invented.
 *
 * Only `queries.ts` may import this file (ESLint enforces it).
 * Delete it in Phase 3, once queries read from Supabase.
 */
import type { ReportStatus } from "@/features/status/rules";
import type { Category, ReportDetail, TimelineEntry } from "./types";

export const DEMO_CATEGORIES: Category[] = [
  { slug: "water-sanitation", name: "Water and Sanitation" },
  { slug: "electricity", name: "Electricity" },
  { slug: "roads-potholes", name: "Roads and Potholes" },
  { slug: "waste-management", name: "Waste Management" },
  { slug: "streetlights", name: "Streetlights" },
  { slug: "public-infrastructure", name: "Public Infrastructure" },
  { slug: "other", name: "Other" },
];

const HOUR = 3_600_000;

/** Builds a plausible history: submitted -> under review -> current status. */
function buildTimeline(id: string, createdAt: string, status: ReportStatus) {
  const start = new Date(createdAt).getTime();
  const at = (hours: number) => new Date(start + hours * HOUR).toISOString();
  const entries: TimelineEntry[] = [
    { id: `${id}-1`, previousStatus: null, newStatus: "submitted", actor: "Resident", note: null, createdAt: at(0) },
  ];
  if (status === "submitted") return entries;

  entries.push({
    id: `${id}-2`, previousStatus: "submitted", newStatus: "under_review",
    actor: "Moderator (demo)", note: null, createdAt: at(2),
  });
  if (status === "under_review") return entries;

  const last: Omit<TimelineEntry, "id" | "previousStatus" | "createdAt"> =
    status === "community_confirmed"
      ? { newStatus: status, actor: "Automatic", note: "Confirmation threshold reached (demo)." }
      : status === "resolved"
        ? { newStatus: status, actor: "Moderator (demo)", note: "Closed after community reports that the problem was fixed." }
        : status === "reopened"
          ? { newStatus: status, actor: "Resident", note: "The problem has come back." }
          : { newStatus: status, actor: "Moderator (demo)", note: "Recorded from community information. This is not an official statement." };
  entries.push({ id: `${id}-3`, previousStatus: "under_review", createdAt: at(26), ...last });
  return entries;
}

function demoReport(
  n: number,
  categorySlug: string,
  title: string,
  description: string,
  suburb: string | null,
  status: ReportStatus,
  confirmationCount: number,
  photoCount: number,
  createdAt: string,
): ReportDetail {
  const category = DEMO_CATEGORIES.find((item) => item.slug === categorySlug);
  if (!category) throw new Error(`Unknown demo category: ${categorySlug}`);
  const id = `demo-${n}`;

  return {
    id,
    code: `DEMO-${String(n).padStart(2, "0")}`,
    title,
    description,
    category,
    suburb,
    status,
    confirmationCount,
    photoCount,
    createdAt,
    timeline: buildTimeline(id, createdAt, status),
  };
}

export const DEMO_REPORTS: ReportDetail[] = [
  demoReport(1, "water-sanitation", "Water leaking from a pipe at the corner",
    "Water has been running into the road since the morning. A few homes nearby report low pressure and the tar is starting to break up.",
    "Example Park", "community_confirmed", 25, 3, "2026-12-03T07:30:00Z"),
  demoReport(2, "roads-potholes", "Deep pothole in the left lane",
    "A deep pothole near the entrance has already damaged a few tyres. Drivers swerve into the next lane to avoid it.",
    "Sample Heights", "under_review", 9, 2, "2026-12-02T15:10:00Z"),
  demoReport(3, "streetlights", "Three streetlights out along one block",
    "The whole block has been dark for about a week, which makes the walk home unsafe.",
    "Example Park", "submitted", 0, 1, "2026-12-01T18:45:00Z"),
  demoReport(4, "waste-management", "Illegal dumping next to the open field",
    "Building rubble and household waste keep being dumped beside the field. It is growing every weekend.",
    "Demo Gardens", "acknowledged", 31, 2, "2026-11-28T09:00:00Z"),
  demoReport(5, "electricity", "Power outage affecting several homes",
    "No electricity since Monday evening on this street. Neighbours say the box on the pole was sparking before it went off.",
    "Sample Heights", "in_progress", 47, 0, "2026-11-26T05:20:00Z"),
  demoReport(6, "public-infrastructure", "Broken playground swing",
    "One swing has a snapped chain and hangs at an angle. Children still try to use it.",
    null, "resolved", 12, 1, "2026-11-20T11:00:00Z"),
  demoReport(7, "water-sanitation", "Sewage overflow near the walkway",
    "Sewage is bubbling out of a manhole onto the walkway. It smells strongly and children cross here to get to school.",
    "Demo Gardens", "reopened", 19, 2, "2026-11-15T08:15:00Z"),
  demoReport(8, "other", "Fallen tree branch blocking the pavement",
    "A large branch came down in the wind and blocks the pavement, so people walk on the road.",
    "Example Park", "submitted", 1, 0, "2026-11-12T13:40:00Z"),
];
