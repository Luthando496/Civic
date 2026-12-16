import { STATUS_STYLES } from "@/features/status/components/status-badge";
import { STATUS_LABELS } from "@/features/status/rules";
import { formatDateTime } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import type { TimelineEntry } from "../types";

/** Newest first. Every entry names who made the change and why. */
export function ReportTimeline({ entries }: { entries: TimelineEntry[] }) {
  const newestFirst = [...entries].reverse();

  return (
    <ol className="grid">
      {newestFirst.map((entry, index) => {
        const isLast = index === newestFirst.length - 1;
        return (
          <li key={entry.id} className="relative flex gap-4 pb-6 last:pb-0">
            {!isLast && (
              <span aria-hidden className="absolute left-[7px] top-5 h-full w-0.5 bg-border" />
            )}
            <span
              aria-hidden
              className={cn(
                "relative mt-1 size-4 shrink-0 rounded-full ring-4 ring-card",
                STATUS_STYLES[entry.newStatus].dot,
              )}
            />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-semibold">
                  {entry.previousStatus
                    ? `${STATUS_LABELS[entry.previousStatus]} → ${STATUS_LABELS[entry.newStatus]}`
                    : "Report submitted"}
                </span>
                <time dateTime={entry.createdAt} className="text-xs text-muted-foreground">
                  {formatDateTime(entry.createdAt)}
                </time>
              </p>
              <p className="text-xs text-muted-foreground">by {entry.actor}</p>
              {entry.note && (
                <p className="mt-2 rounded-xl bg-muted px-3 py-2 text-sm">{entry.note}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
