import { useId } from "react";

// Vertical bars made of plain divs: one bar per month, the count written above it.
export default function MonthlyBarChart({
  title = "Repairs per month",
  data,
}: {
  title?: string;
  data: { month: string; count: number }[];
}) {
  const titleId = useId(); // links the heading to the section for screen readers

  // The tallest bar is the biggest count. If every count is 0 we use 1 to avoid dividing by zero.
  const max = Math.max(1, ...data.map((m) => m.count));

  return (
    <section className="rounded-2xl border border-border bg-surface p-5" aria-labelledby={titleId}>
      <h2 id={titleId} className="text-sm font-semibold">{title}</h2>

      {data.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No data yet</p>
      ) : (
        <>
          <ul className="mt-4 flex h-48 items-end gap-3 border-b border-border" aria-label={title}>
            {data.map((m) => (
              <li key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-xs text-muted">{m.count}</span>
                {/* 85% leaves room above the tallest bar for its number */}
                <div className="w-full rounded-t-md bg-accent" style={{ height: `${(m.count / max) * 85}%` }} />
              </li>
            ))}
          </ul>
          <ul className="mt-1.5 flex gap-3 text-xs text-muted" aria-hidden="true">
            {data.map((m) => (
              <li key={m.month} className="flex-1 text-center">{m.month}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
