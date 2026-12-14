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

  if (loading) {
    return (
      <main className="px-7 py-6">
        <h1 className="text-2xl font-bold">My queue</h1>
        <p className="mt-4 text-muted">Loading your devices...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="px-7 py-6">
        <h1 className="text-2xl font-bold">My queue</h1>
        <p className="mt-4 text-red-600" role="alert">
          {error}
        </p>
      </main>
    );
  }

  if (devices.length === 0) {
    return (
      <main className="px-7 py-6">
        <h1 className="text-2xl font-bold">My queue</h1>
        <p className="mt-4 text-muted">No devices assigned to you yet</p>
      </main>
    );
  }

  // Devices waiting for parts (shown separately as "on hold")
  const waitingDevices = devices.filter((d) => d.status === "Waiting for parts");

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
              key={statusLabel}
              aria-label={statusLabel}
              className="min-h-48 rounded-2xl bg-surface p-3"
            >
              <h2 className="mb-3 text-xs font-semibold uppercase text-muted">
                {statusLabel} · {devicesInStatus.length}
              </h2>

              <ul className="flex flex-col gap-3">
                {devicesInStatus.length === 0 && (
                  <li className="rounded-xl border border-dashed border-border p-3 text-center text-xs text-muted">
                    No devices here
                  </li>
                )}
                {devicesInStatus.map((device) => (
                  <li
                    key={device.id}
                    className="rounded-xl border border-border bg-surface p-3 shadow-sm"
                  >
                    <div className="text-sm font-semibold">{item.device}</div>
                    <div className="mt-1 text-xs text-muted">{item.problem}</div>
                    <div className="mt-1 text-xs text-muted">Client: {item.client}</div>
                    {item.slot && <div className="mt-1 text-xs text-muted">Drop-off: {item.slot}</div>}
                    <div className="mt-2">
                      <StatusBadge status={device.status} />
                    </div>

                    {/* Estimated ready date */}
                    {device.estimated_ready && (
                      <div className="mt-2 text-xs text-muted">
                        Est. ready:{" "}
                        {new Date(device.estimated_ready).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </div>
                    )}

                    {/* Status selector dropdown */}
                    <div className="mt-3">
                      <StatusSelect
                        deviceId={device.id}
                        currentStatus={device.status}
                        onStatusChange={(newStatus) => handleStatusChange(device.id, newStatus)}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {/* "Waiting for parts" lane: separate section below the main flow */}
      {waitingDevices.length > 0 && (
        <section
          aria-label="Waiting for parts (on hold)"
          className="mt-6 rounded-2xl border-2 border-dashed border-waiting-border bg-waiting-box/30 p-4"
        >
          <div className="mb-3 flex items-center gap-2">
            {/* Pause icon */}
            <svg
              className="h-4 w-4 text-waiting-text"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <h2 className="text-sm font-semibold uppercase text-waiting-text">
              On hold · {waitingDevices.length}
            </h2>
          </div>
          <p className="mb-3 text-xs text-waiting-text">
            Returns to In repair when parts arrive
          </p>

          {/* Grid layout for waiting devices, responsive */}
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {waitingDevices.map((device) => (
              <li
                key={device.id}
                className="rounded-xl border-2 border-waiting-border bg-surface p-3 shadow-sm"
              >
                {/* Device name */}
                <div className="text-sm font-semibold">{device.name}</div>

                {/* Problem description */}
                {device.problem && (
                  <div className="mt-1 text-xs text-muted">{device.problem}</div>
                )}

                {/* Client name */}
                {device.client?.full_name && (
                  <div className="mt-1 text-xs text-muted">
                    Client: {device.client.full_name}
                  </div>
                )}

                {/* Status badge with amber accent */}
                <div className="mt-2">
                  <StatusBadge status={device.status} />
                </div>

                {/* Estimated ready date */}
                {device.estimated_ready && (
                  <div className="mt-2 text-xs text-muted">
                    Est. ready:{" "}
                    {new Date(device.estimated_ready).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </div>
                )}

                {/* Status selector dropdown */}
                <div className="mt-3">
                  <StatusSelect
                    deviceId={device.id}
                    currentStatus={device.status}
                    onStatusChange={(newStatus) => handleStatusChange(device.id, newStatus)}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
