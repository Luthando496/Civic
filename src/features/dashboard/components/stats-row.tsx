import type { DashboardStats } from "../stats";

const ITEMS: { key: keyof DashboardStats; label: string }[] = [
  { key: "total", label: "Reports sent" },
  { key: "open", label: "Waiting" },
  { key: "inProgress", label: "In progress" },
  { key: "resolved", label: "Resolved" },
  { key: "confirmationsReceived", label: "Confirmations from neighbours" },
];

export function StatsRow({ stats }: { stats: DashboardStats }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {ITEMS.map(({ key, label }) => (
        <div key={key} className="rounded-2xl border bg-card p-4">
          <dd className="font-display text-3xl font-extrabold text-primary">{stats[key]}</dd>
          <dt className="text-xs text-muted-foreground">{label}</dt>
        </div>
      ))}
    </dl>
  );
}
