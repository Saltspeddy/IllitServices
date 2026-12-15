// One number with a label, e.g. "Repairs this month: 47".
export default function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string; // optional small line under the number
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 text-3xl font-bold">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </div>
  );
}
