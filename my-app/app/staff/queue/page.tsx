"use client";

import { useState, useEffect } from "react";
import StatusBadge from "@/components/StatusBadge";
import StatusSelect from "@/components/StatusSelect";
import { getDevices, type Device, type Status } from "@/lib/devices";

// Main workflow columns (excluding "Waiting for parts" which gets special treatment)
const MAIN_COLUMNS: Status[] = ["Received", "Diagnosed", "In repair", "Ready for pickup"];

export default function QueuePage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load devices assigned to this engineer
  useEffect(() => {
    async function loadDevices() {
      try {
        const data = await getDevices();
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
      prev.map((d) => (d.id === deviceId ? { ...d, status: newStatus } : d))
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

  return (
    <main className="px-7 py-6">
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

                    {/* Status badge */}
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
