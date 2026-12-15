import { useId } from "react";
import { formatDate, formatDays } from "@/lib/format";
import type { Statistics } from "@/lib/statistics";

// One row per engineer: finished repairs, average time and repairs still open.
export default function EngineerTable({
  title = "Engineer activity",
  engineers,
}: {
  title?: string;
  engineers: Statistics["engineers"];
}) {
  const titleId = useId();

  return (
    <section className="rounded-2xl border border-border bg-surface p-5" aria-labelledby={titleId}>
      <h2 id={titleId} className="text-sm font-semibold">{title}</h2>

      {engineers.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No engineers yet</p>
      ) : (
        // overflow-x-auto lets the table scroll sideways on a narrow phone screen
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="text-xs text-muted">
              <tr>
                <th className="py-2 font-medium">Engineer</th>
                <th className="py-2 font-medium">Joined</th>
                <th className="py-2 font-medium">Completed</th>
                <th className="py-2 font-medium">Average time</th>
                <th className="py-2 font-medium">Open now</th>
              </tr>
            </thead>
            <tbody>
              {engineers.map((e) => (
                <tr key={e.id} className="border-t border-border">
                  <td className="py-3 font-medium">{e.full_name ?? "Unnamed engineer"}</td>
                  <td className="py-3">{formatDate(e.joined_at)}</td>
                  <td className="py-3">{e.completed}</td>
                  <td className="py-3">{formatDays(e.avg_days)}</td>
                  <td className="py-3">{e.open_now}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
