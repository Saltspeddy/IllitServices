"use client";

import Link from "next/link";
import { useEffect, useState, type DragEvent } from "react";
import StatusBadge from "@/components/StatusBadge";
import { STEPS, type Status } from "@/lib/repairs";
import type { QueueItem } from "@/lib/queue";
import { updateStatus } from "@/lib/devices";
import { getIncomingRequests, getQueue, type EngineerDevice } from "@/lib/requests";
import { formatSlot } from "@/lib/schedule";
import { TO_DB, TO_STEP } from "@/lib/status-map";
import { errorMessage } from "@/lib/errors";

// Turns a device row from the database into the shape the board's cards expect.
function toQueueItem(d: EngineerDevice): QueueItem {
  return {
    id: d.id,
    device: d.name,
    problem: d.problem ?? "",
    client: d.client?.full_name ?? "Unknown client",
    slot: d.slot_start ? formatSlot(d.slot_start) : "",
    status: TO_STEP[d.status],
  };
}

export default function QueuePage() {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [overColumn, setOverColumn] = useState<Status | null>(null);
  const [newRequests, setNewRequests] = useState(0);

  // Loads this engineer's accepted devices when the page opens. RLS makes sure they only get their own.
  // At the same time, counts the requests still waiting to be accepted (for the button).
  useEffect(() => {
    let ignore = false; // becomes true if the page closes before the answer arrives

    Promise.all([getQueue(), getIncomingRequests()])
      .then(([queue, requests]) => {
        if (ignore) return;
        setItems(queue.map(toQueueItem));
        setNewRequests(requests.length);
      })
      .catch((err) => {
        if (!ignore) setError(errorMessage(err, "Could not load your queue."));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  async function moveTo(id: string, status: Status) {
    const item = items.find((i) => i.id === id);
    if (!item || item.status === status) return;
    const previous = item.status; // remembered in case saving fails

    // 1. Move the card right away, so the board feels fast.
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
    setError(null);
    setNotice("Saving...");

    try {
      // 2. Save it in the database. The database trigger notify_status_change
      //    then creates the notification for the client by itself.
      await updateStatus(id, TO_DB[status]);

      const label = STEPS.find((s) => s.key === status)?.label;
      setNotice(
        status === "ready"
          ? `${item.device}: the client was told it is ready for pickup.`
          : `${item.device} moved to "${label}". The client can see the update.`
      );
    } catch (err) {
      // 3. Saving failed: put the card back where it was and say why.
      setItems((prev) => prev.map((i) => (i.id === id ? { ...i, status: previous } : i)));
      setNotice("");
      setError(errorMessage(err, "Could not save the new status."));
    }
  }

  function handleDrop(e: DragEvent<HTMLElement>, status: Status) {
    e.preventDefault();
    setOverColumn(null);
    const id = e.dataTransfer.getData("text/plain");
    if (id) moveTo(id, status);
  }

  return (
    <main className="px-7 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">My queue</h1>
          <p className="mt-0.5 text-sm text-muted">
            Drag a card to a new column to update the status and notify the client
          </p>
        </div>
        <Link
          href="/staff/requests"
          className="inline-flex h-11 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          {newRequests === 1 ? "1 new request" : `${newRequests} new requests`}
        </Link>
      </div>

      <p role="status" className="mt-3 min-h-5 text-sm font-medium text-accent">
        {notice}
      </p>

      {loading && <p className="text-sm text-muted">Loading your queue...</p>}

      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      <div className="mt-2 grid auto-cols-[minmax(200px,1fr)] grid-flow-col items-start gap-3.5 overflow-x-auto pb-2">
        {STEPS.map((step) => {
          const column = items.filter((i) => i.status === step.key);
          return (
            <section
              key={step.key}
              aria-label={step.label}
              onDragOver={(e) => {
                e.preventDefault();
                setOverColumn(step.key);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOverColumn(null);
              }}
              onDrop={(e) => handleDrop(e, step.key)}
              className={
                "min-h-48 rounded-2xl p-1 transition-colors " +
                (overColumn === step.key ? "bg-accent-soft" : "")
              }
            >
              <h2 className="mb-2.5 px-1 text-xs font-semibold uppercase text-muted">
                {step.label} · {column.length}
              </h2>

              <ul className="flex flex-col gap-2.5">
                {column.length === 0 && (
                  <li className="rounded-xl border border-dashed border-border p-3 text-center text-xs text-muted">
                    No devices here
                  </li>
                )}
                {column.map((item) => (
                  <li
                    key={item.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", item.id);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    className={
                      "cursor-grab rounded-xl border bg-surface p-3 active:cursor-grabbing " +
                      (item.status === "in-repair" ? "border-accent ring-1 ring-accent" : "border-border")
                    }
                  >
                    <div className="text-sm font-semibold">{item.device}</div>
                    <div className="mt-1 text-xs text-muted">{item.problem}</div>
                    <div className="mt-1 text-xs text-muted">Client: {item.client}</div>
                    {item.slot && <div className="mt-1 text-xs text-muted">Drop-off: {item.slot}</div>}
                    <div className="mt-2">
                      <StatusBadge status={item.status} />
                    </div>

                    {/* Backup for phones and keyboard users, where dragging is not possible */}
                    <label htmlFor={`move-${item.id}`} className="sr-only">
                      Move {item.device} to another status
                    </label>
                    <select
                      id={`move-${item.id}`}
                      value={item.status}
                      onChange={(e) => moveTo(item.id, e.target.value as Status)}
                      className="mt-3 h-8 w-full rounded-lg border border-border bg-surface px-2 text-xs text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
                    >
                      {STEPS.map((s) => (
                        <option key={s.key} value={s.key}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}