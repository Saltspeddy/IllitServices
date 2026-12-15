"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import { getDevices, type Device } from "@/lib/devices";

export default function DevicesPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load the client's devices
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

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-8">
        <h1 className="text-2xl font-bold">My devices</h1>
        <p className="mt-4 text-muted">Loading your devices...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-8">
        <h1 className="text-2xl font-bold">My devices</h1>
        <p className="mt-4 text-red-600" role="alert">
          {error}
        </p>
      </main>
    );
  }

  return (
    <div className="bg-soft-waves min-h-screen">
  <div className="relative"> 
    <main className="mx-auto max-w-3xl px-6 py-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">My devices</h1>
      </div>

      {devices.length === 0 ? (
        <p className="mt-6 text-muted">
          You have no devices yet. Your engineer will add them when you drop one off.
        </p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {devices.map((d) => (
            <li key={d.id}>
              <Link
                href={`/client/devices/${d.id}`}
                className="block rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold">{d.name}</div>
                    <div className="text-sm text-muted">{d.problem || "No description"}</div>
                  </div>
                  <StatusBadge status={d.status} />
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 text-xs text-muted">
                  <span>Engineer: {d.engineer?.full_name || "Unassigned"}</span>
                  <span>
                    Estimated:{" "}
                    {d.estimated_ready
                      ? new Date(d.estimated_ready).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "Not set yet"}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
    </div>
    </div>
  );
}
