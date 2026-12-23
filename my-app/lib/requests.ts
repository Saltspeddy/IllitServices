import { supabase } from "@/lib/supabase";
import type { Status } from "@/lib/devices";

// A device as the engineer sees it in the queue.
export type EngineerDevice = {
  id: string;
  name: string;
  problem: string | null;
  status: Status;
  created_at: string;
  accepted_at: string | null;
  closed_at: string | null; // when the device was completed (set by the database), empty until then
  client: { full_name: string | null } | null;
};

const COLUMNS = `id, name, problem, status, created_at, accepted_at, closed_at,
  client:profiles!devices_client_id_fkey(full_name)`;

// My queue: the devices assigned to me that were accepted (registered at the counter). Oldest first.
// (RLS already limits the rows to this engineer's devices.)
export async function getQueue(): Promise<EngineerDevice[]> {
  const { data, error } = await supabase
    .from("devices")
    .select(COLUMNS)
    .not("accepted_at", "is", null)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data ?? []) as unknown as EngineerDevice[];
}