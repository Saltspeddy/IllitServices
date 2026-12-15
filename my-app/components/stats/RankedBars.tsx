import { useId } from "react";

// A list where each row shows its share of the total, as a percentage and a horizontal bar.
export default function RankedBars({
  title,
  items,
}: {
  title: string;
  items: { label: string; count: number }[];
}) {
  const titleId = useId();

  // Percentages are count / total. If the total is 0 every row shows 0% (no dividing by zero).
  const total = items.reduce((sum, item) => sum + item.count, 0);
  const percentOf = (count: number) => (total > 0 ? Math.round((count / total) * 100) : 0);

  return (
    <section className="rounded-2xl border border-border bg-surface p-5" aria-labelledby={titleId}>
      <h2 id={titleId} className="text-sm font-semibold">{title}</h2>

      {items.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No data yet</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3 text-sm">
          {items.map((item) => (
            <li key={item.label}>
              <div className="flex justify-between gap-3">
                <span>{item.label}</span>
                <span className="text-muted">{percentOf(item.count)}%</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-border">
                <div className="h-2 rounded-full bg-accent" style={{ width: `${percentOf(item.count)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
