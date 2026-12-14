import { supabase } from "@/lib/supabase";

export const STATUSES = [
  "Received",
  "Diagnosed",
  "In repair",
  "Waiting for parts",
  "Ready for pickup",
] as const;
export type Status = (typeof STATUSES)[number];

export type Device = {
  id: string;
  name: string;
  problem: string | null;
  status: Status;
  estimated_ready: string | null;
  created_at: string;
  engineer: { full_name: string | null } | null;
  client: { full_name: string | null } | null;
};

// RLS filters this automatically: a client gets their devices, an engineer gets theirs
export async function getDevices(): Promise<Device[]> {
  const { data, error } = await supabase
    .from("devices")
    .select(
      `id, name, problem, status, estimated_ready, created_at,
       engineer:profiles!devices_engineer_id_fkey(full_name),
       client:profiles!devices_client_id_fkey(full_name)`
    )
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as unknown as Device[];
}

// Get a single device by ID with engineer and client names
// Returns null if not found or if RLS blocks access
export async function getDevice(id: string): Promise<Device | null> {
  const { data, error } = await supabase
    .from("devices")
    .select(
      `id, name, problem, status, estimated_ready, created_at,
       engineer:profiles!devices_engineer_id_fkey(full_name),
       client:profiles!devices_client_id_fkey(full_name)`
    )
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

// Check if a status change is valid (forward-only rule with one exception)
export function canMoveTo(currentStatus: Status, newStatus: Status): boolean {
  const currentIndex = STATUSES.indexOf(currentStatus);
  const newIndex = STATUSES.indexOf(newStatus);
  
  // Exception: "Waiting for parts" can go back to "In repair"
  if (currentStatus === "Waiting for parts" && newStatus === "In repair") {
    return true;
  }
  
  // General rule: can only move forward or stay the same, never backward
  return newIndex >= currentIndex;
}

export async function updateStatus(deviceId: string, newStatus: Status, currentStatus: Status) {
  // Guard: enforce forward-only status changes in code before calling Supabase
  if (!canMoveTo(currentStatus, newStatus)) {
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