// DESIGN ONLY: the numbers below are sample data so the page can be seen and styled.
// The real figures get connected here later.

const REPAIRS_PER_MONTH = [
  { month: "Jun", value: 31 },
  { month: "Jul", value: 38 },
  { month: "Aug", value: 35 },
  { month: "Sep", value: 46 },
  { month: "Oct", value: 42 },
  { month: "Nov", value: 47 },
];

const DEVICES = [
  { label: "Phones", percent: 42 },
  { label: "Laptops", percent: 31 },
  { label: "Consoles", percent: 15 },
  { label: "TVs", percent: 8 },
  { label: "Other", percent: 4 },
];

const FAILURES = [
  { label: "Cracked screen", percent: 34 },
  { label: "Battery", percent: 22 },
  { label: "Does not power on", percent: 18 },
  { label: "Overheating", percent: 12 },
  { label: "Water damage", percent: 8 },
  { label: "Other", percent: 6 },
];

const ENGINEERS = [
  { name: "Andrei P.", completed: 21, avgTime: "2.8 days", open: 4 },
  { name: "Ioana M.", completed: 18, avgTime: "3.5 days", open: 3 },
  { name: "Mihai D.", completed: 8, avgTime: "4.1 days", open: 2 },
];

const KPIS = [
  { label: "Repairs this month", value: "47" },
  { label: "Average repair time", value: "3.2 days" },
  { label: "Revenue this month", value: "18,450 RON" },
  { label: "Low-stock items", value: "5" },
];

const card = "rounded-2xl border border-border bg-surface p-5";

function BarList({ rows }: { rows: { label: string; percent: number }[] }) {
  return (
    <ul className="mt-4 flex flex-col gap-3 text-sm">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex justify-between gap-3">
            <span>{r.label}</span>
            <span className="text-muted">{r.percent}%</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-border">
            <div className="h-2 rounded-full bg-accent" style={{ width: `${r.percent}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function StatisticsPage() {
  const max = Math.max(...REPAIRS_PER_MONTH.map((m) => m.value));

  return (
    <div className="bg-soft-waves relative h-dvh overflow-hidden">
    <main className="relative h-full overflow-y-auto px-7 py-6">
      <h1 className="text-2xl font-bold">Statistics</h1>
      <p className="mt-0.5 text-sm text-muted">Last 6 months</p>

      <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {KPIS.map((k) => (
          <div key={k.label} className={card}>
            <div className="text-xs text-muted">{k.label}</div>
            <div className="mt-1 text-3xl font-bold">{k.value}</div>
          </div>
        ))}
      </div>

      <div className="mt-3.5 grid gap-3.5 lg:grid-cols-[2fr_1fr]">
        <section className={card} aria-labelledby="repairs-title">
          <h2 id="repairs-title" className="text-sm font-semibold">Repairs per month</h2>
          <ul className="mt-4 flex h-48 items-end gap-3 border-b border-border" aria-label="Repairs per month">
            {REPAIRS_PER_MONTH.map((m) => (
              <li key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-xs text-muted">{m.value}</span>
                <div className="w-full rounded-t-md bg-accent" style={{ height: `${(m.value / max) * 85}%` }} />
              </li>
            ))}
          </ul>
          <ul className="mt-1.5 flex gap-3 text-xs text-muted" aria-hidden="true">
            {REPAIRS_PER_MONTH.map((m) => (
              <li key={m.month} className="flex-1 text-center">{m.month}</li>
            ))}
          </ul>
        </section>

        <section className={card} aria-labelledby="devices-title">
          <h2 id="devices-title" className="text-sm font-semibold">Most common devices</h2>
          <BarList rows={DEVICES} />
        </section>
      </div>

      <div className="mt-3.5 grid gap-3.5 lg:grid-cols-[1fr_2fr]">
        <section className={card} aria-labelledby="failures-title">
          <h2 id="failures-title" className="text-sm font-semibold">Most common failures</h2>
          <BarList rows={FAILURES} />
        </section>

        <section className={card} aria-labelledby="engineers-title">
          <h2 id="engineers-title" className="text-sm font-semibold">Engineer activity</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="py-2 font-medium">Engineer</th>
                  <th className="py-2 font-medium">Completed</th>
                  <th className="py-2 font-medium">Average time</th>
                  <th className="py-2 font-medium">Open now</th>
                </tr>
              </thead>
              <tbody>
                {ENGINEERS.map((e) => (
                  <tr key={e.name} className="border-t border-border">
                    <td className="py-3 font-medium">{e.name}</td>
                    <td className="py-3">{e.completed}</td>
                    <td className="py-3">{e.avgTime}</td>
                    <td className="py-3">{e.open}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  </div>
  );
}
