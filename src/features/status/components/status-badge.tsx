import { cn } from "@/lib/utils";
import { STATUS_LABELS, type ReportStatus } from "../rules";

// The text label always shows, so colour is never the only signal.
// `badge` colours the pill; `dot` colours the matching timeline marker.
export const STATUS_STYLES: Record<ReportStatus, { badge: string; dot: string }> = {
  submitted: { badge: "bg-slate-200/70 text-slate-800", dot: "bg-slate-400" },
  under_review: { badge: "bg-stone-200 text-stone-800", dot: "bg-stone-500" },
  community_confirmed: { badge: "bg-teal-100 text-teal-900", dot: "bg-teal-600" },
  acknowledged: { badge: "bg-sky-100 text-sky-900", dot: "bg-sky-500" },
  in_progress: { badge: "bg-orange-100 text-orange-900", dot: "bg-orange-400" },
  resolved: { badge: "bg-emerald-100 text-emerald-900", dot: "bg-emerald-500" },
  rejected: { badge: "bg-red-100 text-red-900", dot: "bg-red-500" },
  reopened: { badge: "bg-rose-100 text-rose-900", dot: "bg-rose-500" },
};

export function StatusBadge({ status }: { status: ReportStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        STATUS_STYLES[status].badge,
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
