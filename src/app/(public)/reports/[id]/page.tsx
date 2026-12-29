import { ArrowLeft, Calendar, ImageIcon, MapPin, User, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/features/reports/components/category-icon";
import { ReportTimeline } from "@/features/reports/components/report-timeline";
import { ShareCard } from "@/features/reports/components/share-card";
import { getReport } from "@/features/reports/queries";
import { StatusBadge } from "@/features/status/components/status-badge";
import { formatDateTime } from "@/lib/format-date";

export async function generateMetadata({ params }: PageProps<"/reports/[id]">) {
  const { id } = await params;
  const report = await getReport(id);
  return { title: report?.title ?? "Report not found" };
}

export default async function ReportPage({ params, searchParams }: PageProps<"/reports/[id]">) {
  const { id } = await params;
  const justSubmitted = (await searchParams).submitted === "1";
  const report = await getReport(id);
  if (!report) notFound();

  const photoSlots = Math.min(report.photoCount, 3);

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

            {photoSlots > 0 && (
              <div
                className="grid h-56 gap-2 sm:h-72 sm:grid-cols-[2fr_1fr]"
                role="img"
                aria-label={`${report.photoCount} photo placeholders`}
              >
                <div className="grid place-items-center rounded-2xl bg-sky-100 text-sky-600">
                  <ImageIcon aria-hidden className="size-10" />
                </div>
                {photoSlots > 1 && (
                  <div className="grid gap-2">
                    <div className="grid place-items-center rounded-2xl bg-sky-50 text-sky-500">
                      <ImageIcon aria-hidden className="size-6" />
                    </div>
                    {photoSlots > 2 && (
                      <div className="grid place-items-center rounded-2xl bg-ink text-sm font-semibold text-ink-foreground">
                        +{report.photoCount - 2} photos
                      </div>
                    )}
                  </div>
                )}
              </div>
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
          <section className="grid gap-3 rounded-3xl border bg-card p-5">
            <p className="flex items-baseline gap-2">
              <span className="font-display text-5xl font-extrabold text-primary">
                {report.confirmationCount}
              </span>
              <span className="text-sm text-muted-foreground">
                {report.confirmationCount === 1 ? "resident confirmed this" : "residents confirmed this"}
              </span>
            </p>
            <Button disabled className="h-11 gap-2 rounded-xl">
              <Users aria-hidden />
              I see this too
            </Button>
            <p className="text-xs text-muted-foreground">
              The confirm button is not working yet. One
              confirmation per resident. Confirmations are community evidence,
              not official verification.
            </p>
          </section>

          <ShareCard />
        </aside>
      </div>
    </div>
  );
}
