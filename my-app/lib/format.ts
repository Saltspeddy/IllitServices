// Small helpers that turn numbers into text for the screen.

// Created once and reused: 18450 becomes "18.450 RON".
const ron = new Intl.NumberFormat("ro-RO", {
  style: "currency",
  currency: "RON",
  maximumFractionDigits: 0,
});

export function formatRON(amount: number): string {
  return ron.format(amount);
}

// A date-time from the database ("2025-09-01T09:30:00+00:00") becomes "1 Sept 2025".
// No value, or text that is not a date, becomes "-".
export function formatDate(value: string | null | undefined): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// 3.2 becomes "3.2 days". No value (null) becomes "-".
export function formatDays(days: number | null | undefined): string {
  if (days === null || days === undefined) return "-";
  return `${days.toFixed(1)} days`;
}
