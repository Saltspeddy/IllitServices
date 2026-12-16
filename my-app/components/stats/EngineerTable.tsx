"use client";

import { useId, useState, type ReactNode } from "react";
import { formatDate, formatDays } from "@/lib/format";
import { errorMessage } from "@/lib/errors";
import type { Statistics } from "@/lib/statistics";

// One row per engineer: finished repairs, average time and repairs still open.
// action: something to show next to the title, for example an "Add engineer" button.
// onRemove: if given, every row gets a Remove button (with a "are you sure?" step in the row).
//           It must throw when the change is refused, the message is then shown under the table.
export default function EngineerTable({
  title = "Engineer activity",
  engineers,
  action,
  onRemove,
}: {
  title?: string;
  engineers: Statistics["engineers"];
  action?: ReactNode;
  onRemove?: (engineerId: string) => Promise<void>;
}) {
  const titleId = useId();
  const [confirmId, setConfirmId] = useState<string | null>(null); // the row that is asking "are you sure?"
  const [removingId, setRemovingId] = useState<string | null>(null); // the row being removed right now
  const [removeError, setRemoveError] = useState("");

  async function handleRemove(engineerId: string) {
    if (!onRemove) return;
    setRemovingId(engineerId);
    setRemoveError("");
    try {
      await onRemove(engineerId);
    } catch (err) {
      // The database's own message, for example "Reassign this engineer's active devices first."
      setRemoveError(errorMessage(err, "Could not remove this engineer."));
    } finally {
      setRemovingId(null);
      setConfirmId(null);
    }
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-5" aria-labelledby={titleId}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={titleId} className="text-sm font-semibold">{title}</h2>
        {action}
      </div>

      {engineers.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No engineers yet</p>
      ) : (
        // overflow-x-auto lets the table scroll sideways on a narrow phone screen
        <div className="mt-3 overflow-x-auto">
          <table className={"w-full text-left text-sm " + (onRemove ? "min-w-[680px]" : "min-w-[520px]")}>
            <thead className="text-xs text-muted">
              <tr>
                <th className="py-2 font-medium">Engineer</th>
                <th className="py-2 font-medium">Joined</th>
                <th className="py-2 font-medium">Completed</th>
                <th className="py-2 font-medium">Average time</th>
                <th className="py-2 font-medium">Open now</th>
                {onRemove && (
                  <th className="py-2 font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                )}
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
                  {onRemove && (
                    <td className="py-3 text-right">
                      {confirmId === e.id ? (
                        // The "are you sure?" step, right in the row.
                        <div className="flex flex-wrap items-center justify-end gap-3 text-sm font-semibold">
                          <span className="font-normal text-muted">Remove as engineer?</span>
                          <button
                            type="button"
                            disabled={removingId !== null}
                            onClick={() => handleRemove(e.id)}
                            className="text-red-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
                          >
                            {removingId === e.id ? "Removing..." : "Yes, remove"}
                          </button>
                          <button
                            type="button"
                            disabled={removingId !== null}
                            onClick={() => setConfirmId(null)}
                            className="text-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setRemoveError("");
                            setConfirmId(e.id);
                          }}
                          aria-label={`Remove ${e.full_name ?? "this engineer"}`}
                          className="text-sm font-semibold text-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {removeError && (
        <p className="mt-3 text-sm text-red-600" role="alert">
          {removeError}
        </p>
      )}
    </section>
  );
}
