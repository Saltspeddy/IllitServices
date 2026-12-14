import type { Status as DbStatus } from "@/lib/devices";
import type { Status as StepKey } from "@/lib/repairs";

// The database stores statuses as "In repair", "Waiting for parts", ...
// The UI components (StatusBadge, ProgressStepper, the queue columns) use "in-repair", "waiting-parts", ...
// These two tables translate between them.

export const TO_STEP: Record<DbStatus, StepKey> = {
  "Received": "received",
  "Diagnosed": "diagnosed",
  "In repair": "in-repair",
  "Waiting for parts": "waiting-parts",
  "Ready for pickup": "ready",
};

export const TO_DB: Record<StepKey, DbStatus> = {
  "received": "Received",
  "diagnosed": "Diagnosed",
  "in-repair": "In repair",
  "waiting-parts": "Waiting for parts",
  "ready": "Ready for pickup",
};
