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
};

export default function StatusBadge({ status }: { status: Status }) {
  // Normalize to new format for consistent display
  const normalizedStatus: NewStatus = status in STATUS_MAP ? STATUS_MAP[status as OldStatus] : status as NewStatus;
  
  return (
    <span className={"shrink-0 rounded-full px-3 py-1 text-xs font-semibold " + STYLES[normalizedStatus]}>
      {normalizedStatus}
    </span>
  );
}
