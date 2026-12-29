import { ArrowLeft, Calendar, MapPin, User } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryIcon } from "@/features/reports/components/category-icon";
import { ReportTimeline } from "@/features/reports/components/report-timeline";
import { ShareCard } from "@/features/reports/components/share-card";
import { FlagForm } from "@/features/flags/components/flag-form";
import { ConfirmPanel } from "@/features/confirmations/components/confirm-panel";
import { getViewerContext } from "@/features/confirmations/queries";
import { getApprovedPhotos } from "@/features/photos/queries";
import { isUuid } from "@/features/reports/filters";
import { getReport } from "@/features/reports/queries";
import { ReopenForm } from "@/features/status/components/reopen-form";
import { StatusBadge } from "@/features/status/components/status-badge";
import { STATUS_LABELS, STATUS_MEANINGS } from "@/features/status/rules";
import { formatDateTime } from "@/lib/format-date";

export async function generateMetadata({ params }: PageProps<"/reports/[id]">) {
  const { id } = await params;
  const report = await getReport(id);
  return { title: report?.title ?? "Report not found" };
}

export default async function ReportPage({ params, searchParams }: PageProps<"/reports/[id]">) {
  const { id } = await params;
  const query = await searchParams;
  const submittedFlag = query.submitted === "1";
  const pendingPhotos = Number(query.pending) || 0;
  const failedPhotos = Number(query.failed) || 0;
  if (!isUuid(id)) notFound();

  // Three independent lookups, run together: each round trip to the database costs time.
  const [report, photos, viewer] = await Promise.all([getReport(id), getApprovedPhotos(id), getViewerContext(id)]);
  if (!report) notFound();
  // The "thank you" banners are for the reporter only, so a crafted link cannot make a page say it.
  const justSubmitted = submittedFlag && viewer.isOwner;

  return (
    <div className="grid gap-5">
      <Link
        href="/reports"
        className="flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Back to reports
      </Link>

      {justSubmitted && (
        <p role="status" className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
          Thank you. Your report is now public on CivicPulse. CivicPulse is independent, so this report has
          not been sent to a municipality. You can share the link below.
        </p>
      )}

      {justSubmitted && pendingPhotos > 0 && (
        <p role="status" className="rounded-2xl border bg-card p-4 text-sm">
          {pendingPhotos === 1 ? "Your photo is" : `Your ${pendingPhotos} photos are`} waiting for a moderator
          to check before being shown publicly.
        </p>
      )}
      {justSubmitted && failedPhotos > 0 && (
        <p role="status" className="rounded-2xl border border-destructive/40 bg-card p-4 text-sm text-destructive">
          {failedPhotos === 1 ? "One photo" : `${failedPhotos} photos`} could not be saved. Your report was
          saved without {failedPhotos === 1 ? "it" : "them"}.
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div className="grid gap-5">
          <article className="grid gap-5 rounded-3xl border bg-card p-6 sm:p-8">
            <header className="grid gap-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <StatusBadge status={report.status} />
                <span className="inline-flex items-center gap-1.5 rounded-full bg-muted py-0.5 pl-0.5 pr-2.5 font-semibold">
                  <CategoryIcon slug={report.category.slug} className="size-5 rounded-full" />
                  {report.category.name}
                </span>
                <span className="text-muted-foreground">Report #{report.code}</span>
              </div>
              <h1 className="text-3xl font-extrabold sm:text-4xl">{report.title}</h1>
              <p className="max-w-prose text-sm text-muted-foreground">
                <strong className="text-foreground">{STATUS_LABELS[report.status]}:</strong>{" "}
                {STATUS_MEANINGS[report.status]}
              </p>
              <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                <li className="flex items-center gap-1.5">
                  <MapPin aria-hidden className="size-4" />
                  {report.suburb ?? "Area not given"}
                </li>
                <li className="flex items-center gap-1.5">
                  <Calendar aria-hidden className="size-4" />
                  Submitted <time dateTime={report.createdAt}>{formatDateTime(report.createdAt)}</time>
                </li>
                <li className="flex items-center gap-1.5">
                  <User aria-hidden className="size-4" />
                  Reported by a resident
                </li>
              </ul>
            </header>

            {photos.length > 0 && (
              <ul className="grid gap-2 sm:grid-cols-3">
                {photos.map((photo, index) => (
                  <li key={photo.id}>
                    <a href={photo.url} target="_blank" rel="noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed link, already resized */}
                      <img
                        src={photo.thumbnailUrl}
                        alt={`Photo ${index + 1} of ${photos.length} of this problem, added by the reporter`}
                        width={photo.width ?? undefined}
                        height={photo.height ?? undefined}
                        loading="lazy"
                        className="aspect-4/3 w-full rounded-2xl border object-cover"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            )}

            <p className="max-w-prose text-base leading-relaxed">{report.description}</p>
          </article>

          <section aria-labelledby="timeline" className="rounded-3xl border bg-card p-6 sm:p-8">
            <h2 id="timeline" className="mb-5 text-xl font-bold">
              Report timeline
            </h2>
            <ReportTimeline entries={report.timeline} />
          </section>
        </div>

        <aside className="grid gap-5 lg:sticky lg:top-24">
          <ConfirmPanel
            reportId={report.id}
            count={report.confirmationCount}
            viewer={viewer}
            canConfirm={report.status !== "rejected"}
          />
          {viewer.isOwner && report.status === "resolved" && <ReopenForm reportId={report.id} />}

          <ShareCard />
          {viewer.signedIn && !viewer.isOwner && <FlagForm reportId={report.id} />}
        </aside>
      </div>
    </div>
  );
}
