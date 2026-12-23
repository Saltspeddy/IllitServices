"use client";

import { useRef, useState } from "react";
import { STATUSES, type Status, updateStatus, canMoveTo } from "@/lib/devices";
import { errorMessage } from "@/lib/errors";

type StatusSelectProps = {
  deviceId: string;
  deviceName?: string; // used in the "are you sure?" question when completing the device
  currentStatus: Status;
  onStatusChange?: (newStatus: Status) => void;
};

export default function StatusSelect({ deviceId, deviceName, currentStatus, onStatusChange }: StatusSelectProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState("");

  // The "are you sure?" pop-up for completing a device.
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [completing, setCompleting] = useState(false); // true while the database is saving
  const [completeError, setCompleteError] = useState("");

  // A completed device can never be changed, so its whole select is switched off.
  const isCompleted = currentStatus === "Completed";

  // "Completed" is only offered at the very end of the repair (from "Ready for pickup").
  // Every other device does not see it, so the list stays short and clear.
  const offered = STATUSES.filter((s) => s !== "Completed" || currentStatus === "Ready for pickup" || isCompleted);

  async function handleChange(newStatus: Status) {
    if (newStatus === currentStatus) return;

    // Completing cannot be undone, so nothing is saved yet: we ask first.
    // The select is controlled by currentStatus, so it simply stays on the old status.
    if (newStatus === "Completed") {
      setCompleteError("");
      dialogRef.current?.showModal();
      return;
    }

    setIsUpdating(true);
    setError("");

    // Optimistic update
    if (onStatusChange) onStatusChange(newStatus);

    try {
      await updateStatus(deviceId, newStatus, currentStatus);
    } catch (err) {
      // Revert on failure
      if (onStatusChange) onStatusChange(currentStatus);
      setError(errorMessage(err, "Failed to update status"));
    } finally {
      setIsUpdating(false);
    }
  }

  // Only the "Mark as completed" button of the pop-up gets here. This is the only place
  // that saves "Completed". If the database refuses, its message is shown in the pop-up.
  async function confirmComplete() {
    setCompleting(true);
    setCompleteError("");
    try {
      await updateStatus(deviceId, "Completed", currentStatus);
      dialogRef.current?.close();
      if (onStatusChange) onStatusChange("Completed");
    } catch (err) {
      setCompleteError(errorMessage(err, "Could not complete this device."));
    } finally {
      setCompleting(false);
    }
  }

  const name = deviceName ?? "this device";

  return (
    <div>
      <label htmlFor={`status-${deviceId}`} className="sr-only">
        Change device status
      </label>
      <select
        id={`status-${deviceId}`}
        value={currentStatus}
        onChange={(e) => handleChange(e.target.value as Status)}
        disabled={isUpdating || isCompleted}
        title={isCompleted ? "A completed device can no longer be changed" : undefined}
        className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:opacity-50"
      >
        {offered.map((status) => {
          // Disable the stages that are not allowed (earlier ones, see canMoveTo)
          const isDisabled = !canMoveTo(currentStatus, status);
          // The last step is worded as an action, because it cannot be undone.
          const label = status === "Completed" && !isCompleted ? "Mark as completed" : status;
          return (
            <option key={status} value={status} disabled={isDisabled}>
              {label}
            </option>
          );
        })}
      </select>
      {error && (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {error}
        </p>
      )}

      {/* Only a device at "Ready for pickup" can be completed, so only it needs the pop-up. */}
      {currentStatus === "Ready for pickup" && (
        <dialog
          ref={dialogRef}
          aria-labelledby={`complete-question-${deviceId}`}
          // A click on the backdrop closes it, unless the database is busy saving.
          onClick={(e) => e.target === dialogRef.current && !completing && dialogRef.current?.close()}
          // Escape closes it too, but not while saving.
          onCancel={(e) => completing && e.preventDefault()}
          onClose={() => setCompleteError("")}
          className="m-auto w-full max-w-md rounded-2xl border border-border bg-surface p-0 text-foreground backdrop:bg-black/40"
        >
          <div className="flex flex-col gap-4 p-6">
            <p id={`complete-question-${deviceId}`} className="text-base font-semibold">
              Mark {name} as completed? This closes the job and its chat, and it cannot be undone.
            </p>

            {completeError && (
              <p className="text-sm text-red-600" role="alert">
                {completeError}
              </p>
            )}

            <div className="flex justify-end gap-2">
              {/* Cancel comes first, so it is the button the keyboard starts on: the safe choice. */}
              <button
                type="button"
                disabled={completing}
                onClick={() => dialogRef.current?.close()}
                className="h-11 rounded-lg border border-border px-4 text-sm font-semibold hover:bg-grey-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={completing}
                onClick={confirmComplete}
                className="h-11 rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-60"
              >
                {completing ? "Saving..." : "Mark as completed"}
              </button>
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
