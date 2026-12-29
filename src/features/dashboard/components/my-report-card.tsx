import { EyeOff, Hourglass, ImageOff, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { CategoryIcon } from "@/features/reports/components/category-icon";
import { StatusBadge } from "@/features/status/components/status-badge";
import { formatDate } from "@/lib/format-date";
import type { MyReport } from "../queries";

/** One of the resident's own reports, with the private details only they can see. */
export function MyReportCard({ report }: { report: MyReport }) {
  const { photos } = report;
  return (
    <article className="relative flex gap-4 rounded-3xl border bg-card p-4 shadow-sm focus-within:ring-2 focus-within:ring-ring">
      <CategoryIcon slug={report.categorySlug} className="size-14" />

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <StatusBadge status={report.status} />
          <span>{report.code}</span>
          <span>{report.categoryName}</span>
          <time dateTime={report.createdAt} className="ml-auto">
            {formatDate(report.createdAt)}
          </time>
        </div>

        <h3 className="text-base font-bold leading-snug">
          <Link href={`/reports/${report.id}`} className="outline-none after:absolute after:inset-0 after:rounded-3xl">
            {report.title}
          </Link>
        </h3>

        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <li className="flex items-center gap-1">
            <MapPin aria-hidden className="size-4" />
            {report.suburb ?? "Area not given"}
          </li>
          <li className="flex items-center gap-1 font-medium text-primary">
            <Users aria-hidden className="size-4" />
            {report.confirmationCount} confirmed
          </li>
          {photos.pending > 0 && (
            <li className="flex items-center gap-1">
              <Hourglass aria-hidden className="size-4" />
              {photos.pending} {photos.pending === 1 ? "photo" : "photos"} awaiting review
            </li>
          )}
          {photos.rejected > 0 && (
            <li className="flex items-center gap-1">
              <ImageOff aria-hidden className="size-4" />
              {photos.rejected} {photos.rejected === 1 ? "photo" : "photos"} not approved
            </li>
          )}
        </ul>

        {report.isHidden && (
          <p className="relative flex items-start gap-2 rounded-xl bg-muted px-3 py-2 text-sm">
            <EyeOff aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>
              A moderator has hidden this report from the public.
              {report.hiddenReason ? ` Reason: ${report.hiddenReason}` : ""}
            </span>
          </p>
        )}
        {report.status === "rejected" && (
          <p className="rounded-xl bg-muted px-3 py-2 text-sm">
            This report was not published
            {report.rejectionNote ? `. Moderator's note: ${report.rejectionNote}` : "."}
          </p>
        )}
      </div>
    </article>
  );
}
