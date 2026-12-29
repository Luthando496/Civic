import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ClipboardList, Plus } from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/features/auth/session";
import { MyReportCard } from "@/features/dashboard/components/my-report-card";
import { StatsRow } from "@/features/dashboard/components/stats-row";
import { StatusFilter } from "@/features/dashboard/components/status-filter";
import { getMyConfirmed, getMyReports, getMyStats } from "@/features/dashboard/queries";
import { getProfile } from "@/features/profile/queries";
import { parseReportFilters } from "@/features/reports/filters";
import { ReportCard } from "@/features/reports/components/report-card";

export const metadata: Metadata = { title: "My dashboard" };

const pagerClass = "grid size-10 place-items-center rounded-xl border bg-card hover:bg-secondary";

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const viewer = await requireUser("/dashboard");
  const filters = parseReportFilters(await searchParams);
  const [profile, stats, mine, confirmed] = await Promise.all([
    getProfile(viewer.id),
    getMyStats(viewer.id),
    getMyReports(viewer.id, { status: filters.status, page: filters.page }),
    getMyConfirmed(viewer.id),
  ]);

  const pageHref = (page: number) => {
    const params = new URLSearchParams({ page: String(page) });
    if (filters.status) params.set("status", filters.status);
    return `/dashboard?${params}`;
  };

  return (
    <div className="grid gap-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl font-extrabold">My reports</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Hello, {profile.displayName}. Here is what happened to the problems you reported.
          </p>
        </div>
        <Button asChild className="h-11 gap-2 rounded-xl">
          <Link href="/report/new">
            <Plus aria-hidden className="size-4" />
            Report an issue
          </Link>
        </Button>
      </header>

      <StatsRow stats={stats} />

      <section aria-labelledby="mine" className="grid gap-4">
        <h2 id="mine" className="text-xl font-bold">
          Reports you sent
        </h2>
        <StatusFilter key={filters.status} status={filters.status} />

        {mine.items.length === 0 ? (
          <EmptyState title={filters.status ? "No reports with that status" : "You have not reported anything yet"} icon={ClipboardList}>
            {filters.status ? (
              <Link href="/dashboard" className="underline underline-offset-4">
                Show all my reports
              </Link>
            ) : (
              <>
                Saw a pothole, a broken streetlight or a water leak? Tell your neighbours about it.{" "}
                <Link href="/report/new" className="font-semibold underline underline-offset-4">
                  Report an issue
                </Link>
              </>
            )}
          </EmptyState>
        ) : (
          <>
            <ul className="grid gap-3">
              {mine.items.map((report) => (
                <li key={report.id}>
                  <MyReportCard report={report} />
                </li>
              ))}
            </ul>
            {mine.pageCount > 1 && (
              <nav aria-label="Pages" className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  Page {mine.page} of {mine.pageCount}
                </span>
                <div className="flex gap-2">
                  {mine.page > 1 && (
                    <Link href={pageHref(mine.page - 1)} className={pagerClass} aria-label="Previous page">
                      <ChevronLeft aria-hidden className="size-5" />
                    </Link>
                  )}
                  {mine.page < mine.pageCount && (
                    <Link href={pageHref(mine.page + 1)} className={pagerClass} aria-label="Next page">
                      <ChevronRight aria-hidden className="size-5" />
                    </Link>
                  )}
                </div>
              </nav>
            )}
          </>
        )}
      </section>

      {confirmed.length > 0 && (
        <section aria-labelledby="confirmed" className="grid gap-4">
          <h2 id="confirmed" className="text-xl font-bold">
            Reports you confirmed
          </h2>
          <ul className="grid gap-3">
            {confirmed.map((report) => (
              <li key={report.id}>
                <ReportCard report={report} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
