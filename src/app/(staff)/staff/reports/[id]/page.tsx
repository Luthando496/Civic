import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ReportTimeline } from "@/features/reports/components/report-timeline";
import { ActionButton } from "@/features/staff/components/action-button";
import { HideForm } from "@/features/staff/components/hide-form";
import { StatusForm } from "@/features/staff/components/status-form";
import { resolveFlag, reviewPhoto } from "@/features/staff/actions";
import { getStaffReport } from "@/features/staff/queries";
import { requireStaff } from "@/features/staff/session";
import { StatusBadge } from "@/features/status/components/status-badge";
import { STATUS_MEANINGS } from "@/features/status/rules";
import { formatDateTime } from "@/lib/format-date";

export const metadata: Metadata = { title: "Moderate report" };

export default async function StaffReportPage({ params }: PageProps<"/staff/reports/[id]">) {
  const { id } = await params;
  await requireStaff(`/staff/reports/${id}`);
  const report = await getStaffReport(id);
  if (!report) notFound();

  const openFlags = report.flags.filter((flag) => !flag.resolved);
  const acknowledgement = report.timeline.find((entry) => entry.actor !== "Resident" && entry.actor !== "Automatic" && entry.newStatus === "acknowledged");

  return (
    <div className="grid gap-5">
      <Link href="/staff/reports" className="flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden className="size-4" /> Back to reports
      </Link>

      <div className="grid gap-5 lg:grid-cols-[1fr_24rem] lg:items-start">
        <div className="grid gap-5">
          <article className="grid gap-4 rounded-3xl border bg-card p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <StatusBadge status={report.status} />
              <span className="text-muted-foreground">{report.code} · {report.categoryName}</span>
              {report.isHidden && <span className="rounded-full bg-muted px-2.5 py-0.5 font-semibold">Hidden from public</span>}
            </div>
            <h1 className="text-3xl font-extrabold">{report.title}</h1>
            <p className="whitespace-pre-line text-base leading-relaxed">{report.description}</p>
            <dl className="grid gap-1 text-sm text-muted-foreground">
              <div>Area: {report.suburb ?? "not given"}</div>
              <div>Submitted: <time dateTime={report.createdAt}>{formatDateTime(report.createdAt)}</time></div>
              <div>Reported by: {report.reporterName ?? "an account that no longer exists"}</div>
              {report.isHidden && report.hiddenReason && <div>Hidden because: {report.hiddenReason}</div>}
            </dl>
          </article>

          <section aria-labelledby="provenance" className="grid gap-2 rounded-3xl border bg-card p-6 text-sm">
            <h2 id="provenance" className="text-lg font-bold">What is known, and from whom</h2>
            <ul className="grid gap-2">
              <li><strong>User-submitted:</strong> the title, description, location and photos were written by one resident and are not verified.</li>
              <li><strong>Community evidence:</strong> {report.confirmationCount} {report.confirmationCount === 1 ? "resident says" : "residents say"} they see the same problem. This is not verification.</li>
              <li>
                <strong>Acknowledgement:</strong>{" "}
                {acknowledgement
                  ? `recorded by ${acknowledgement.actor}${acknowledgement.note ? `: "${acknowledgement.note}"` : ""}`
                  : "none recorded. Do not mark a report acknowledged without a source."}
              </li>
            </ul>
            <p className="text-muted-foreground">Current status: {STATUS_MEANINGS[report.status]}</p>
          </section>

          {report.photos.length > 0 && (
            <section aria-labelledby="photos" className="grid gap-3 rounded-3xl border bg-card p-6">
              <h2 id="photos" className="text-lg font-bold">Photos</h2>
              <ul className="grid gap-4 sm:grid-cols-2">
                {report.photos.map((photo, index) => (
                  <li key={photo.id} className="grid gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed link to a private photo */}
                    <img src={photo.url} alt={`Photo ${index + 1} submitted with this report`} className="aspect-4/3 w-full rounded-2xl border object-cover" />
                    <p className="text-sm font-semibold capitalize">{photo.reviewState}</p>
                    <div className="flex flex-wrap gap-2">
                      {photo.reviewState !== "approved" && (
                        <ActionButton action={reviewPhoto} fields={{ imageId: photo.id, state: "approved" }} label="Approve" pendingLabel="Approving…" variant="default" />
                      )}
                      {photo.reviewState !== "rejected" && (
                        <ActionButton action={reviewPhoto} fields={{ imageId: photo.id, state: "rejected" }} label="Reject" pendingLabel="Rejecting…" variant="destructive" />
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="timeline" className="rounded-3xl border bg-card p-6">
            <h2 id="timeline" className="mb-5 text-lg font-bold">Timeline</h2>
            <ReportTimeline entries={report.timeline} />
          </section>
        </div>

        <aside className="grid gap-5 lg:sticky lg:top-24">
          {openFlags.length > 0 && (
            <section aria-labelledby="flags" className="grid gap-3 rounded-3xl border border-destructive/40 bg-card p-5">
              <h2 id="flags" className="text-base font-bold">Flags from residents</h2>
              <ul className="grid gap-3">
                {openFlags.map((flag) => (
                  <li key={flag.id} className="grid gap-2 text-sm">
                    <p>&ldquo;{flag.reason}&rdquo;</p>
                    <ActionButton action={resolveFlag} fields={{ flagId: flag.id }} label="Mark resolved" pendingLabel="Saving…" />
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section aria-labelledby="status-change" className="grid gap-3 rounded-3xl border bg-card p-5">
            <h2 id="status-change" className="text-base font-bold">Status</h2>
            <StatusForm reportId={report.id} status={report.status} />
          </section>
          <section aria-labelledby="visibility" className="grid gap-3 rounded-3xl border bg-card p-5">
            <h2 id="visibility" className="text-base font-bold">Visibility</h2>
            <HideForm reportId={report.id} isHidden={report.isHidden} />
          </section>
          {!report.isHidden && report.status !== "rejected" && (
            <Link href={`/reports/${report.id}`} className="text-sm font-medium underline underline-offset-4">View the public page</Link>
          )}
        </aside>
      </div>
    </div>
  );
}
