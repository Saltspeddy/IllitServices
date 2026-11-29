import { STEPS, type Status } from "@/lib/repairs";

// Tailwind only generates classes it can find written out in full in your files.
// So we list them here as complete strings instead of building them like `bg-${status}-box`.
const STYLES: Record<Status, string> = {
  received: "bg-received-box text-received-text",
  diagnosed: "bg-diagnosed-box text-diagnosed-text",
  "in-repair": "bg-in-repair-box text-in-repair-text",
  "waiting-parts": "bg-waiting-box text-waiting-text",
  ready: "bg-ready-box text-ready-text",
};

export default function StatusBadge({ status }: { status: Status }) {
  const label = STEPS.find((s) => s.key === status)?.label ?? status;
  return (
    <span className={"shrink-0 rounded-full px-3 py-1 text-xs font-semibold " + STYLES[status]}>
      {label}
    </span>
  );
}
