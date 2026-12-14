"use client";

import { useState } from "react";
import { STATUSES, type Status, updateStatus, canMoveTo } from "@/lib/devices";

type StatusSelectProps = {
  deviceId: string;
  currentStatus: Status;
  onStatusChange?: (newStatus: Status) => void;
};

export default function StatusSelect({ deviceId, currentStatus, onStatusChange }: StatusSelectProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState("");

  // Find the current status index to determine which options to disable
  const currentIndex = STATUSES.indexOf(currentStatus);
  const isLastStage = currentIndex === STATUSES.length - 1;

  async function handleChange(newStatus: Status) {
    if (newStatus === currentStatus) return;

    setIsUpdating(true);
    setError("");

    // Optimistic update
    if (onStatusChange) onStatusChange(newStatus);

    try {
      await updateStatus(deviceId, newStatus, currentStatus);
    } catch (err) {
      // Revert on failure
      if (onStatusChange) onStatusChange(currentStatus);
      setError(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <div>
      <label htmlFor={`status-${deviceId}`} className="sr-only">
        Change device status
      </label>
      <select
        id={`status-${deviceId}`}
        value={currentStatus}
        onChange={(e) => handleChange(e.target.value as Status)}
        disabled={isUpdating || isLastStage}
        className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:opacity-50"
      >
        {STATUSES.map((status) => {
          // Disable earlier stages (backward moves are not allowed)
          const isDisabled = !canMoveTo(currentStatus, status);
          return (
            <option key={status} value={status} disabled={isDisabled}>
              {status}
            </option>
          );
        })}
      </select>
      {error && (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
