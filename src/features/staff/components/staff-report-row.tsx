import { EyeOff, Flag, Hourglass, Users } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/features/status/components/status-badge";
import { formatDate } from "@/lib/format-date";
import type { StaffReportRow } from "../queries";

export function StaffReportRowItem({ report }: { report: StaffReportRow }) {
  return (
    <article className="relative grid gap-1.5 rounded-2xl border bg-card p-4 focus-within:ring-2 focus-within:ring-ring">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <StatusBadge status={report.status} />
        <span>{report.code}</span>
        <span>{report.categoryName}</span>
        <time dateTime={report.createdAt} className="ml-auto">
          {formatDate(report.createdAt)}
        </time>
      </div>
      <h3 className="font-bold leading-snug">
        <Link href={`/staff/reports/${report.id}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl">
          {report.title}
        </Link>
      </h3>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <li>{report.suburb ?? "Area not given"}</li>
        <li className="flex items-center gap-1"><Users aria-hidden className="size-4" />{report.confirmationCount} confirmed</li>
        {report.pendingPhotos > 0 && (
          <li className="flex items-center gap-1 font-medium text-foreground"><Hourglass aria-hidden className="size-4" />{report.pendingPhotos} photo(s) to review</li>
        )}
        {report.openFlags > 0 && (
          <li className="flex items-center gap-1 font-medium text-destructive"><Flag aria-hidden className="size-4" />{report.openFlags} open flag(s)</li>
        )}
        {report.isHidden && (
          <li className="flex items-center gap-1 font-medium"><EyeOff aria-hidden className="size-4" />Hidden from public</li>
        )}
      </ul>
    </article>
  );
}
