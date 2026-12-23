"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import DevicePictures from "@/components/DevicePictures";
import { getDevice, type Device } from "@/lib/devices";

// The main stages for the progress tracker (excludes "Waiting for parts", which is shown at "In repair")
const TRACKER_STEPS = ["Received", "Diagnosed", "In repair", "Ready for pickup", "Completed"];
// The short words written under the dots, in the same order
const TRACKER_LABELS = ["Received", "Diagnosed", "In repair", "Ready", "Completed"];

export default function DevicePage() {
  const params = useParams();
  const id = params?.id as string;
  
  const [device, setDevice] = useState<Device | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDevice() {
      if (!id) return;
      
      try {
        const data = await getDevice(id);
        setDevice(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load device");
      } finally {
        setLoading(false);
      }
    }

    loadDevice();
  }, [id]);

  if (loading) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-8">
        <Link href="/client/devices" className="text-sm font-semibold text-accent hover:underline">
          Back to my devices
        </Link>
        <p className="mt-4 text-muted">Loading device details...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-8">
        <Link href="/client/devices" className="text-sm font-semibold text-accent hover:underline">
          Back to my devices
        </Link>
        <p className="mt-4 text-red-600" role="alert">
          {error}
        </p>
      </main>
    );
  }

  if (!device) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-8">
        <Link href="/client/devices" className="text-sm font-semibold text-accent hover:underline">
          Back to my devices
        </Link>
        <div className="mt-8 text-center">
          <p className="text-muted">Device not found or you don&apos;t have access to it.</p>
          <Link
            href="/client/devices"
            className="mt-4 inline-block text-sm font-semibold text-accent hover:underline"
          >
            Return to your devices
          </Link>
        </div>
      </main>
    );
  }

  // Determine current step index for the progress tracker
  // "Waiting for parts" maps to "In repair" position on the tracker
  const displayStatus = device.status === "Waiting for parts" ? "In repair" : device.status;
  const currentStepIndex = TRACKER_STEPS.indexOf(displayStatus);
  const isWaiting = device.status === "Waiting for parts";
  const isCompleted = device.status === "Completed"; // the last dot is then filled: there is nothing left to do

  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <Link href="/client/devices" className="text-sm font-semibold text-accent hover:underline">
        Back to my devices
      </Link>

      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <div className="text-sm text-muted">Repair #{device.id}</div>
          <h1 className="text-2xl font-bold">{device.name}</h1>
          <p className="text-sm text-muted">{device.problem || "No description"}</p>
        </div>
        <StatusBadge status={device.status} />
      </div>

      <section className="mt-6 rounded-2xl border border-border bg-surface p-5">
        {/* Progress tracker showing the 4 main stages */}
        <ol className="flex items-center" aria-label="Repair progress">
          {TRACKER_STEPS.map((step, i) => (
            <li key={step} className="flex flex-1 items-center last:flex-none">
              <span
                className={
                  "h-3.5 w-3.5 shrink-0 rounded-full " +
                  (i < currentStepIndex || (i === currentStepIndex && isCompleted)
                    ? "bg-accent"
                    : i === currentStepIndex
                    ? "border-4 border-accent bg-surface"
                    : "bg-border")
                }
                aria-current={i === currentStepIndex ? "step" : undefined}
              >
                <span className="sr-only">{step}</span>
              </span>
              {i < TRACKER_STEPS.length - 1 && (
                <span
                  className={
                    "mx-1 h-0.5 flex-1 " + (i < currentStepIndex ? "bg-accent" : "bg-border")
                  }
                />
              )}
            </li>
          ))}
        </ol>
        <div className="mt-2 flex justify-between text-xs text-muted" aria-hidden="true">
          {TRACKER_LABELS.map((label, i) => (
            <span key={label} className={i === currentStepIndex ? "font-semibold text-foreground" : ""}>
              {label}
            </span>
          ))}
        </div>

        {/* Show amber "On hold" notice when waiting for parts */}
        {isWaiting && (
          <div className="mt-4 rounded-lg border border-waiting-border bg-waiting-box px-3 py-2 text-sm text-waiting-text">
            <div className="flex items-center gap-2">
              {/* Pause icon */}
              <svg
                className="h-4 w-4 shrink-0"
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
              <span className="font-semibold">On hold: waiting for parts</span>
            </div>
          </div>
        )}

        <p className="mt-4 text-sm text-muted">
          Engineer: {device.engineer?.full_name || "Unassigned"}. Estimated:{" "}
          {device.estimated_ready
            ? new Date(device.estimated_ready).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "Not set yet"}
          .
        </p>
      </section>

      <DevicePictures deviceId={device.id} />
    </main>
  );
}
