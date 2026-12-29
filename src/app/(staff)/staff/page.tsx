import type { Metadata } from "next";
import Link from "next/link";
import { BarList } from "@/features/staff/components/bar-list";
import { StaffReportRowItem } from "@/features/staff/components/staff-report-row";
import { getOverview, listStaffReports } from "@/features/staff/queries";
import { requireStaff } from "@/features/staff/session";

export const metadata: Metadata = { title: "Moderation overview" };

function Tile({ value, label, href, attention = false }: { value: number; label: string; href?: string; attention?: boolean }) {
  const body = (
    <div className={`rounded-2xl border bg-card p-4 ${attention && value > 0 ? "border-primary ring-1 ring-primary" : ""}`}>
      <dd className="font-display text-3xl font-extrabold text-primary">{value}</dd>
      <dt className="text-xs text-muted-foreground">{label}</dt>
    </div>
  );
  return href ? <Link href={href} className="block">{body}</Link> : body;
}

export default async function StaffOverviewPage() {
  await requireStaff("/staff");
  const [overview, recent] = await Promise.all([
    getOverview(),
    listStaffReports({ q: "", status: "", category: "", page: 1 }, 5),
  ]);
  const { byStatus } = overview;

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="text-4xl font-extrabold">Moderation overview</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Live counts from the database. Nothing on this page is sample data.
        </p>
      </header>

      <section aria-label="Needs your attention">
        <h2 className="mb-2 text-lg font-bold">Needs your attention</h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Tile value={byStatus.submitted} label="New reports not yet reviewed" href="/staff/reports?status=submitted" attention />
          <Tile value={overview.pendingPhotos} label="Photos waiting for review" href="/staff/photos" attention />
          <Tile value={overview.openFlags} label="Open flags from residents" href="/staff/flags" attention />
        </dl>
      </section>

      <section aria-label="All reports">
        <h2 className="mb-2 text-lg font-bold">All reports</h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          <Tile value={overview.total} label="Total reports" href="/staff/reports" />
          <Tile value={overview.last7Days} label="Submitted in the last 7 days" />
          <Tile value={byStatus.under_review} label="Under review" href="/staff/reports?status=under_review" />
          <Tile value={byStatus.community_confirmed} label="Community confirmed" href="/staff/reports?status=community_confirmed" />
          <Tile value={byStatus.acknowledged + byStatus.in_progress} label="Acknowledged or in progress" />
          <Tile value={byStatus.resolved} label="Resolved" href="/staff/reports?status=resolved" />
        </dl>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <BarList
          title="Reports by category"
          items={overview.byCategory.map((c) => ({ label: c.name, count: c.count }))}
          empty="No reports yet."
        />
        <BarList
          title="Reports by area (top 8)"
          items={overview.byArea.map((a) => ({ label: a.area, count: a.count }))}
          empty="No reports yet."
        />
      </div>

      <section aria-labelledby="recent" className="grid gap-3">
        <h2 id="recent" className="text-lg font-bold">Recent submissions</h2>
        {recent.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No reports yet.</p>
        ) : (
          <ul className="grid gap-2">
            {recent.items.map((report) => (
              <li key={report.id}><StaffReportRowItem report={report} /></li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="kinds" className="grid gap-2 rounded-3xl border bg-card p-5 text-sm">
        <h2 id="kinds" className="text-base font-bold">What the labels mean</h2>
        <ul className="grid gap-1 text-muted-foreground">
          <li><strong className="text-foreground">Submitted:</strong> written by one resident. Not verified.</li>
          <li><strong className="text-foreground">Community confirmed:</strong> other residents say they see it too. Evidence, not verification.</li>
          <li><strong className="text-foreground">Acknowledged / In progress:</strong> a moderator recorded this, and the note must say where the information came from. CivicPulse is independent and never speaks for a municipality.</li>
        </ul>
      </section>
    </div>
  );
}
