import type { Metadata } from "next";
import { BarList } from "@/features/staff/components/bar-list";
import { WeeklyChart } from "@/features/staff/components/weekly-chart";
import { getAnalytics } from "@/features/staff/queries";
import { requireStaff } from "@/features/staff/session";

export const metadata: Metadata = { title: "Analytics" };

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="rounded-2xl border bg-card p-4">
      <dd className="font-display text-3xl font-extrabold text-primary">{value}</dd>
      <dt className="text-xs text-muted-foreground">{label}</dt>
    </div>
  );
}

export default async function AnalyticsPage() {
  await requireStaff("/staff/analytics");
  const a = await getAnalytics();

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="text-4xl font-extrabold">Analytics</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Counted live from the reports in the database. Hidden reports are left out. These are reports from residents, not
          official figures, and areas are the suburb names reporters typed.
        </p>
      </header>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat value={a.total} label="Reports (not hidden)" />
        <Stat value={a.unresolved} label="Not yet resolved" />
        <Stat value={a.resolvedCount} label="Resolved" />
        <Stat
          value={a.medianDaysToResolve === null ? "None yet" : a.medianDaysToResolve < 1 ? "Under 1 day" : `${a.medianDaysToResolve} days`}
          label="Median time to resolve"
        />
      </dl>

      <WeeklyChart weeks={a.weekly} />

      <div className="grid gap-4 lg:grid-cols-2">
        <BarList
          title="Reports by category"
          items={a.byCategory.map((c) => ({ label: `${c.name} (${c.unresolved} unresolved)`, count: c.total }))}
          empty="No reports yet."
        />
        <BarList
          title="Reports by area (top 10)"
          items={a.byArea.map((x) => ({ label: x.area, count: x.count }))}
          empty="No reports yet."
        />
        <BarList
          title="Where reports are in the process"
          items={a.byStatus.map((s) => ({ label: s.label, count: s.count }))}
          empty="No reports yet."
        />
        <BarList title="How long unresolved reports have waited" items={a.unresolvedAge} empty="Nothing unresolved." />
      </div>

      <section aria-labelledby="recurring" className="grid gap-3 rounded-3xl border bg-card p-5">
        <h2 id="recurring" className="text-base font-bold">Recurring problems</h2>
        <p className="text-xs text-muted-foreground">
          The same category reported at least twice in the same suburb. A pattern in reports, not proof of a fault.
        </p>
        {a.recurring.length === 0 ? (
          <p className="text-sm text-muted-foreground">No category has been reported twice in the same suburb yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th className="py-1 pr-4 font-semibold">Category</th>
                <th className="py-1 pr-4 font-semibold">Suburb</th>
                <th className="py-1 pr-4 font-semibold">Reports</th>
                <th className="py-1 font-semibold">Unresolved</th>
              </tr>
            </thead>
            <tbody>
              {a.recurring.map((r) => (
                <tr key={`${r.category}-${r.area}`} className="border-t">
                  <td className="py-1 pr-4">{r.category}</td>
                  <td className="py-1 pr-4">{r.area}</td>
                  <td className="py-1 pr-4 tabular-nums">{r.count}</td>
                  <td className="py-1 tabular-nums">{r.unresolved}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
