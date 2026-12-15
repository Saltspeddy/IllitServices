import { supabase } from "@/lib/supabase";
import { removeDevicePictures, uploadDevicePictures } from "@/lib/device-pictures";

export const DEVICE_TYPES = ["Phone", "Laptop", "Tablet", "Console", "TV", "Other"] as const;
export type DeviceType = (typeof DEVICE_TYPES)[number];

export type ClientMatch = {
  id: string;
  full_name: string | null;
  email: string;
  phone: string | null;
};

// What the engineer fills in at the counter.
export type DeviceRegistration = {
  clientId: string;
  engineerId: string;
  deviceType: DeviceType;
  brand: string;
  model: string;
  purchaseYear: number;
  serialNumber: string;
  accessories: string[];
  problem: string;
  failureType: string;
  powersOn: boolean;
  arrivalCondition: string;
  estimatedReady: string; // "2026-12-18", or "" if not set
};

// Clients whose name, username, email or phone contains the text. Only engineers may search.
export async function searchClients(query: string): Promise<ClientMatch[]> {
  const { data, error } = await supabase.rpc("search_clients", { p_query: query.trim() });
  if (error) throw error;
  return (data ?? []) as ClientMatch[];
}

// The device's display name: "Apple iPhone 11", or just the type if brand and model are empty.
export function deviceName(r: Pick<DeviceRegistration, "brand" | "model" | "deviceType">) {
  return `${r.brand.trim()} ${r.model.trim()}`.trim() || r.deviceType;
}

// Save the device. It is accepted straight away, so it appears in the engineer's queue.
// The device id is made here, so the pictures can be uploaded into the device's folder first.
export async function registerDeviceAtCounter(r: DeviceRegistration, pictures: File[] = []) {
  const deviceId = crypto.randomUUID();
  const picturePaths = await uploadDevicePictures(deviceId, pictures);

  const { error } = await supabase.from("devices").insert({
    id: deviceId,
    picture_paths: picturePaths,
    client_id: r.clientId,
    engineer_id: r.engineerId,
    name: deviceName(r),
    problem: r.problem.trim(),
    accepted_at: new Date().toISOString(),
    estimated_ready: r.estimatedReady || null,
    device_type: r.deviceType,
    brand: r.brand.trim(),
    model: r.model.trim(),
    purchase_year: r.purchaseYear,
    serial_number: r.serialNumber.trim() || null,
    accessories: r.accessories,
    failure_type: r.failureType,
    powers_on: r.powersOn,
    arrival_condition: r.arrivalCondition.trim() || null,
  });

  if (error) {
    await removeDevicePictures(picturePaths); // the device was not saved, so its pictures are not needed
    throw error;
  }
}
