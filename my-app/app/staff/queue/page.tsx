"use client";

import { useState, useEffect } from "react";
import StatusBadge from "@/components/StatusBadge";
import StatusSelect from "@/components/StatusSelect";
import { getQueue, type EngineerDevice } from "@/lib/requests";
import { type Status } from "@/lib/devices";
import { formatDate } from "@/lib/format";

// Main workflow columns (excluding "Waiting for parts" which gets special treatment)
const MAIN_COLUMNS: Status[] = ["Received", "Diagnosed", "In repair", "Ready for pickup"];

export default function QueuePage() {
  const [devices, setDevices] = useState<EngineerDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load devices assigned to this engineer that have been accepted
  useEffect(() => {
    async function loadDevices() {
      try {
        const data = await getQueue();
        setDevices(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load devices");
      } finally {
        setLoading(false);
      }
    }

    loadDevices();
  }, []);

  // Optimistically update local state when status changes
  function handleStatusChange(deviceId: string, newStatus: Status) {
    setDevices((prev) =>
      prev.map((d) =>
        d.id === deviceId
          ? {
              ...d,
              status: newStatus,
              // The database fills in closed_at when a device is completed. Until the page loads again,
              // we use the current time, so the "Completed on" date shows right away.
              closed_at: newStatus === "Completed" ? new Date().toISOString() : d.closed_at,
            }
          : d
      )
    );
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

  // Finished and handed over. They cannot change any more, so they go in a closed section at the end.
  const completedDevices = devices.filter((d) => d.status === "Completed");

  return (
    <div className="bg-soft-waves relative h-dvh overflow-hidden">
    <main className="relative h-full overflow-y-auto px-7 py-8">
      <div>
        <h1 className="text-2xl font-bold">My queue</h1>
        <p className="mt-0.5 text-sm text-muted">
          Manage devices assigned to you and update their status
        </p>
      </div>

      {/* Main workflow: grid of 4 columns */}
      <div className="mt-6 grid auto-cols-[minmax(240px,1fr)] grid-flow-col items-start gap-3.5 overflow-x-auto pb-2">
        {MAIN_COLUMNS.map((statusLabel) => {
          const devicesInStatus = devices.filter((d) => d.status === statusLabel);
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
                    {/* Device name + status badge on the same row */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="truncate text-sm font-semibold">{device.name}</div>
                      <StatusBadge status={device.status} />
                    </div>

                    {/* Problem description — one line, truncated */}
                    {device.problem && (
                      <div className="mt-1 truncate text-xs text-muted">{device.problem}</div>
                    )}

                    {/* Client */}
                    <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted">
                      {device.client?.full_name && <span>{device.client.full_name}</span>}
                    </div>

                    {/* Status selector dropdown */}
                    <div className="mt-2">
                      <StatusSelect
                        deviceId={device.id}
                        deviceName={device.name}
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
                {/* Device name + status badge on the same row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="truncate text-sm font-semibold">{device.name}</div>
                  <StatusBadge status={device.status} />
                </div>

                {/* Problem description — one line, truncated */}
                {device.problem && (
                  <div className="mt-1 truncate text-xs text-muted">{device.problem}</div>
                )}

                {/* Client */}
                <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted">
                  {device.client?.full_name && <span>{device.client.full_name}</span>}
                </div>

                {/* Status selector dropdown */}
                <div className="mt-2">
                  <StatusSelect
                    deviceId={device.id}
                        deviceName={device.name}
                    currentStatus={device.status}
                    onStatusChange={(newStatus) => handleStatusChange(device.id, newStatus)}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Completed devices: closed at first, so the active board stays clean. Click the title to open it. */}
      {completedDevices.length > 0 && (
        <details className="group mt-6 rounded-2xl border border-border bg-surface/60 p-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg text-sm font-semibold uppercase text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent [&::-webkit-details-marker]:hidden">
            <span>Completed · {completedDevices.length}</span>
            <svg
              className="h-4 w-4 transition-transform group-open:rotate-180"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </summary>

          {/* No status dropdown here: a completed device can no longer be changed */}
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {completedDevices.map((device) => (
              <li key={device.id} className="rounded-xl border border-border bg-surface p-3 opacity-75">
                <div className="flex items-center justify-between gap-2">
                  <div className="truncate text-sm font-semibold">{device.name}</div>
                  <StatusBadge status={device.status} />
                </div>
                {device.problem && <div className="mt-1 truncate text-xs text-muted">{device.problem}</div>}
                {device.client?.full_name && (
                  <div className="mt-1 text-xs text-muted">{device.client.full_name}</div>
                )}
                {/* The day the device was completed */}
                {device.closed_at && (
                  <div className="mt-1 text-xs text-muted">Completed on {formatDate(device.closed_at)}</div>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </main>
    </div>
    
  );
}
