import { supabase } from "@/lib/supabase";

export const STATUSES = [
  "Received",
  "Diagnosed",
  "In repair",
  "Waiting for parts",
  "Ready for pickup",
  "Completed", // the last stage: the device was handed over, nothing can change any more
] as const;
export type Status = (typeof STATUSES)[number];

export type Device = {
  id: string;
  name: string;
  problem: string | null;
  status: Status;
  estimated_ready: string | null;
  created_at: string;
  closed_at: string | null; // set by the database when the device becomes Completed. The chat closes at that moment.
  engineer: { full_name: string | null } | null;
  client: { full_name: string | null } | null;
};

// What we ask the database for when we load devices: the device itself, plus the engineer's and the client's name.
// It is a separate constant because more than one query uses it.
export const DEVICE_COLUMNS = `id, name, problem, status, estimated_ready, created_at, closed_at,
       engineer:profiles!devices_engineer_id_fkey(full_name),
       client:profiles!devices_client_id_fkey(full_name)`;

// RLS filters this automatically: a client gets their devices, an engineer gets theirs
export async function getDevices(): Promise<Device[]> {
  const { data, error } = await supabase
    .from("devices")
    .select(DEVICE_COLUMNS)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as unknown as Device[];
}

// Get a single device by ID with engineer and client names
// Returns null if not found or if RLS blocks access
export async function getDevice(id: string): Promise<Device | null> {
  const { data, error } = await supabase
    .from("devices")
    .select(DEVICE_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data as unknown as Device | null;
}

export async function getEngineers() {
  const { data, error } = await supabase.rpc("list_engineers");
  if (error) throw error;
  return (data ?? []) as { id: string; full_name: string | null }[];
}

export async function registerDevice(input: { name: string; problem: string; engineer_id: string }) {
  const { error } = await supabase.from("devices").insert(input);
  if (error) throw error;
}

// Check if a status change is valid. The rules, in this order:
// 1. A completed device can never be changed.
// 2. "Completed" can only be set from "Ready for pickup".
// 3. "Waiting for parts" may go back to "In repair" (the one allowed backward move).
// 4. Otherwise a device stays or moves forward (skipping stages is fine), never backward.
// The database enforces the same rules. This only lets the page stop a wrong choice early.
export function canMoveTo(currentStatus: Status, newStatus: Status): boolean {
  if (currentStatus === "Completed") return false;
  if (newStatus === "Completed") return currentStatus === "Ready for pickup";
  if (currentStatus === "Waiting for parts" && newStatus === "In repair") return true;
  return STATUSES.indexOf(newStatus) >= STATUSES.indexOf(currentStatus);
}

export async function updateStatus(deviceId: string, newStatus: Status, currentStatus: Status) {
  // Guard: enforce the rules in code before calling Supabase, with a message that says what is wrong
  if (!canMoveTo(currentStatus, newStatus)) {
    if (currentStatus === "Completed") throw new Error("A completed device can no longer be changed.");
    if (newStatus === "Completed") throw new Error("Only a device that is ready for pickup can be completed.");
    throw new Error("A device cannot move back to an earlier stage.");
  }

  const { data, error } = await supabase
    .from("devices")
    .update({ status: newStatus })
    .eq("id", deviceId)
    .select("id");
  if (error) throw error;
  // RLS blocks silently: 0 rows means this engineer isn't allowed to change that device
  if (!data || data.length === 0) throw new Error("You can't update this device.");
}