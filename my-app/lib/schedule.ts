import { supabase } from "@/lib/supabase";

// ---------- Opening hours ----------
// Drop-off slots: Monday to Friday, 09:00 to 17:00, every 30 minutes.
export const OPEN_HOUR = 9;
export const CLOSE_HOUR = 17;
export const SLOT_MINUTES = 30;
export const DAYS_AHEAD = 14; // how far ahead a client can book

// ---------- Pure helpers (no database, easy to test) ----------

// The next working days (Mon-Fri), starting today, as dates at 00:00 local time.
export function bookableDays(from: Date = new Date()): Date[] {
  const days: Date[] = [];
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    const weekday = d.getDay(); // 0 = Sunday, 6 = Saturday
    if (weekday !== 0 && weekday !== 6) days.push(d);
  }
  return days;
}

// All slot start times of one day, e.g. 09:00, 09:30, ... 16:30.
export function slotsForDay(day: Date): Date[] {
  const slots: Date[] = [];
  for (let minutes = OPEN_HOUR * 60; minutes < CLOSE_HOUR * 60; minutes += SLOT_MINUTES) {
    slots.push(new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes));
  }
  return slots;
}

export function formatDay(d: Date) {
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

export function formatTime(d: Date) {
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

// "Mon 15 Dec, 10:30" from a date string stored in the database.
export function formatSlot(iso: string) {
  const d = new Date(iso);
  return `${formatDay(d)}, ${formatTime(d)}`;
}

// ---------- Database ----------

export type SchedulableDevice = {
  id: string;
  name: string;
  engineer_id: string;
  accepted_at: string | null; // filled in = the engineer accepted it, so the booking is locked
  engineer: { full_name: string | null } | null;
  booking: { id: string; slot_start: string } | null;
};

type Row = Omit<SchedulableDevice, "booking"> & {
  booking: { id: string; slot_start: string } | { id: string; slot_start: string }[] | null;
};

// The client's devices, each with its booking (if it has one). RLS returns only their own.
export async function getMyDevices(): Promise<SchedulableDevice[]> {
  const { data, error } = await supabase
    .from("devices")
    .select(
      `id, name, engineer_id, accepted_at,
       engineer:profiles!devices_engineer_id_fkey(full_name),
       booking:bookings(id, slot_start)`
    )
    .order("created_at", { ascending: false });

  if (error) throw error;
  return ((data ?? []) as unknown as Row[]).map((row) => ({
    ...row,
    booking: Array.isArray(row.booking) ? row.booking[0] ?? null : row.booking,
  }));
}

// Start times already taken for this engineer on this day, as numbers (milliseconds) for easy comparing.
export async function getTakenSlots(engineerId: string, day: Date): Promise<Set<number>> {
  const from = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  const to = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);

  const { data, error } = await supabase.rpc("taken_slots", {
    p_engineer: engineerId,
    p_from: from.toISOString(),
    p_to: to.toISOString(),
  });

  if (error) throw error;
  return new Set(((data ?? []) as string[]).map((iso) => new Date(iso).getTime()));
}

// Reserve a slot. client_id and engineer_id are filled in by the database.
export async function bookSlot(deviceId: string, slotStart: Date) {
  const { error } = await supabase
    .from("bookings")
    .insert({ device_id: deviceId, slot_start: slotStart.toISOString() });

  if (error) {
    // 23505 = "unique violation": someone else booked this slot a moment ago
    if (error.code === "23505") throw new Error("Someone just booked this slot. Please pick another one.");
    throw error;
  }
}

export async function cancelBooking(bookingId: string) {
  const { data, error } = await supabase.from("bookings").delete().eq("id", bookingId).select("id");
  if (error) throw error;
  // RLS does not report an error when it blocks a delete: it just deletes nothing.
  // So we check that one row was really removed.
  if (!data || data.length === 0) {
    throw new Error("This booking can no longer be cancelled, because the engineer already accepted the repair.");
  }
}
