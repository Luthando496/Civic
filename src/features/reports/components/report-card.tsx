import Link from "next/link";
import { MapPin, Users } from "lucide-react";
import { StatusBadge } from "@/features/status/components/status-badge";
import { formatDate } from "@/lib/format-date";
import type { Report } from "../types";
import { CategoryIcon } from "./category-icon";

export function ReportCard({ report }: { report: Report }) {
  return (
    <article className="group relative flex gap-4 rounded-3xl border bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-within:ring-2 focus-within:ring-ring">
      <CategoryIcon slug={report.category.slug} className="size-14" />

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <StatusBadge status={report.status} />
          <span>{report.category.name}</span>
          <time dateTime={report.createdAt} className="ml-auto">
            {formatDate(report.createdAt)}
          </time>
        </div>

        <h3 className="text-base font-bold leading-snug">
          {/* The ::after element makes the whole card clickable. */}
          <Link
            href={`/reports/${report.id}`}
            className="outline-none after:absolute after:inset-0 after:rounded-3xl"
          >
            {report.title}
          </Link>
        </h3>

        <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <dt>
              <MapPin aria-hidden className="size-4" />
              <span className="sr-only">Area</span>
            </dt>
            <dd>{report.suburb ?? "Area not given"}</dd>
          </div>
          <div className="flex items-center gap-1 font-medium text-primary">
            <dt>
              <Users aria-hidden className="size-4" />
              <span className="sr-only">Community confirmations</span>
            </dt>
            <dd>{report.confirmationCount} confirmed</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}
