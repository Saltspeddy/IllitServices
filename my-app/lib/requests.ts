import { supabase } from "@/lib/supabase";
import type { Status } from "@/lib/devices";

// A device as the engineer sees it, plus its booked drop-off time (if any).
export type EngineerDevice = {
  id: string;
  name: string;
  problem: string | null;
  status: Status;
  created_at: string;
  accepted_at: string | null;
  client: { full_name: string | null } | null;
  slot_start: string | null;
};

// What we ask the database for. "booking:bookings(slot_start)" also brings the booking of each device.
const COLUMNS = `id, name, problem, status, created_at, accepted_at,
  client:profiles!devices_client_id_fkey(full_name),
  booking:bookings(slot_start)`;

type Row = Omit<EngineerDevice, "slot_start"> & {
  booking: { slot_start: string } | { slot_start: string }[] | null;
};

// Supabase returns the booking as an object or a list, depending on how it reads the relation.
// This flattens it into one simple field.
function toEngineerDevice(row: Row): EngineerDevice {
  const { booking, ...rest } = row;
  const b = Array.isArray(booking) ? booking[0] : booking;
  return { ...rest, slot_start: b?.slot_start ?? null };
}

// Incoming requests: devices assigned to me that I have not accepted yet. Oldest first.
// (RLS already limits the rows to this engineer's devices.)
export async function getIncomingRequests(): Promise<EngineerDevice[]> {
  const { data, error } = await supabase
    .from("devices")
    .select(COLUMNS)
    .is("accepted_at", null)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return ((data ?? []) as unknown as Row[]).map(toEngineerDevice);
}

// My queue: the devices I already accepted.
export async function getQueue(): Promise<EngineerDevice[]> {
  const { data, error } = await supabase
    .from("devices")
    .select(COLUMNS)
    .not("accepted_at", "is", null)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return ((data ?? []) as unknown as Row[]).map(toEngineerDevice);
}

// Accept one request. The database trigger on_request_accepted then notifies the client.
export async function acceptRequest(deviceId: string) {
  const { data, error } = await supabase
    .from("devices")
    .update({ accepted_at: new Date().toISOString() })
    .eq("id", deviceId)
    .is("accepted_at", null) // only if nobody accepted it in the meantime
    .select("id");

  if (error) throw error;
  // 0 rows changed: already accepted, or this engineer is not allowed to change it (RLS)
  if (!data || data.length === 0) throw new Error("This request could not be accepted. Refresh the page.");
}
