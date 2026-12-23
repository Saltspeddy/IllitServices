import type { Status as NewStatus } from "@/lib/devices";
import type { Status as OldStatus } from "@/lib/repairs";

// Support both old and new status formats
type Status = NewStatus | OldStatus;

// Map old format to new format for display
const STATUS_MAP: Record<OldStatus, NewStatus> = {
  "received": "Received",
  "diagnosed": "Diagnosed",
  "in-repair": "In repair",
  "waiting-parts": "Waiting for parts",
  "ready": "Ready for pickup",
};

// Tailwind only generates classes it can find written out in full in your files.
// So we list them here as complete strings instead of building them like `bg-${status}-box`.
const STYLES: Record<NewStatus, string> = {
  "Received": "bg-received-box text-received-text",
  "Diagnosed": "bg-diagnosed-box text-diagnosed-text",
  "In repair": "bg-in-repair-box text-in-repair-text",
  "Waiting for parts": "bg-waiting-box text-waiting-text",
  "Ready for pickup": "bg-ready-box text-ready-text",
  "Completed": "bg-completed-box text-completed-text",
};

export default function StatusBadge({ status }: { status: Status }) {
  // Normalize to new format for consistent display
  const normalizedStatus: NewStatus = status in STATUS_MAP ? STATUS_MAP[status as OldStatus] : status as NewStatus;
  
  // Completed gets a small check mark, so it never looks like the grey "Received" badge.
  const completed = normalizedStatus === "Completed";

  return (
    <span
      className={
        "shrink-0 rounded-full px-3 py-1 text-xs font-semibold " +
        STYLES[normalizedStatus] +
        (completed ? " inline-flex items-center gap-1" : "")
      }
    >
      {completed && (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 13l4 4L19 7" />
        </svg>
      )}
      {normalizedStatus}
    </span>
  );
}
