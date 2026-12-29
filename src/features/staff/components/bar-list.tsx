/** A plain bar list: each bar is as wide as its share of the largest count, and the number is written out. */
export function BarList({ title, items, empty }: { title: string; items: { label: string; count: number }[]; empty: string }) {
  const max = Math.max(1, ...items.map((item) => item.count));
  return (
    <section aria-label={title} className="grid content-start gap-3 rounded-3xl border bg-card p-5">
      <h2 className="text-base font-bold">{title}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="grid gap-2">
          {items.map((item) => (
            <li key={item.label} className="grid gap-1 text-sm">
              <div className="flex justify-between gap-3">
                <span>{item.label}</span>
                <span className="font-semibold tabular-nums">{item.count}</span>
              </div>
              <div aria-hidden className="h-2 rounded-full bg-muted">
                <div className="h-2 rounded-full bg-primary" style={{ width: `${(item.count / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
