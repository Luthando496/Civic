/**
 * Reports submitted per week, as plain SVG columns. One measure, one colour,
 * so no legend is needed. The numbers are also written out in a table below
 * for screen readers and anyone who wants exact values.
 */
const WIDTH = 600;
const HEIGHT = 180;
const LEFT = 28;
const BOTTOM = 22;

function shortDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-ZA", { day: "numeric", month: "short", timeZone: "UTC" });
}

export function WeeklyChart({ weeks }: { weeks: { week: string; count: number }[] }) {
  const max = Math.max(1, ...weeks.map((w) => w.count));
  const plotH = HEIGHT - BOTTOM;
  const slot = (WIDTH - LEFT) / Math.max(1, weeks.length);
  const barW = Math.min(28, slot * 0.6);

  return (
    <section aria-labelledby="weekly" className="grid gap-3 rounded-3xl border bg-card p-5">
      <h2 id="weekly" className="text-base font-bold">Reports submitted each week</h2>
      <p className="text-xs text-muted-foreground">Last 12 weeks. Each column is the week starting on the date shown.</p>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Column chart of reports submitted per week. The busiest week had ${max} reports.`} className="h-auto w-full text-muted-foreground">
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={LEFT} x2={WIDTH} y1={plotH - plotH * f * 0.95} y2={plotH - plotH * f * 0.95} stroke="currentColor" strokeOpacity={f === 0 ? 0.5 : 0.18} />
            <text x={LEFT - 6} y={plotH - plotH * f * 0.95 + 4} textAnchor="end" fontSize="11" fill="currentColor">
              {Math.round(max * f)}
            </text>
          </g>
        ))}
        {weeks.map((w, i) => {
          const h = (w.count / max) * plotH * 0.95;
          const x = LEFT + i * slot + (slot - barW) / 2;
          return (
            <g key={w.week}>
              <title>{`Week of ${shortDate(w.week)}: ${w.count} ${w.count === 1 ? "report" : "reports"}`}</title>
              {w.count > 0 && <rect x={x} y={plotH - h} width={barW} height={h} rx={4} className="fill-primary" />}
              {i % 2 === 0 && (
                <text x={x + barW / 2} y={HEIGHT - 6} textAnchor="middle" fontSize="10" fill="currentColor">
                  {shortDate(w.week)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <details className="text-sm">
        <summary className="cursor-pointer font-medium">View as a table</summary>
        <table className="mt-2 w-full text-left">
          <thead><tr><th className="py-1 pr-4 font-semibold">Week starting</th><th className="py-1 font-semibold">Reports</th></tr></thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w.week} className="border-t"><td className="py-1 pr-4">{shortDate(w.week)}</td><td className="py-1 tabular-nums">{w.count}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
