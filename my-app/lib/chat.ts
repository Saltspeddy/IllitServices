import { supabase } from "@/lib/supabase";
import { DEVICE_COLUMNS, type Device } from "@/lib/devices";

export type Message = {
    id: string;
    device_id: string;
    sender_id: string;
    body: string;
    created_at: string;
};

const COLUMNS = "id, device_id, sender_id, body, created_at";

export async function getMyUserId(): Promise<string | null> {
    const { data } = await supabase.auth.getUser();
    return data.user?.id ?? null;
}

export async function getMessages(deviceId: string): Promise<Message[]> {
    const { data, error } = await supabase
        .from("messages")
        .select(COLUMNS)
        .eq("device_id", deviceId)
        .order("created_at", { ascending: true });

    if (error) throw error;
    return (data ?? []) as Message[];
}

export async function sendMessage(deviceId: string, body: string): Promise<Message> {
    const { data, error } = await supabase
        .from("messages")
        .insert({ device_id: deviceId, body: body.trim() })
        .select(COLUMNS)
        .single();

    if (error) throw error;
    return data as Message;
}

export function subscribeToMessages(deviceId: string, onNew: (message: Message) => void): () => void {
    const channel = supabase
        .channel(`chat-${deviceId}`)
        .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "messages", filter: `device_id=eq.${deviceId}` },
            (payload) => onNew(payload.new as Message)
        )
        .subscribe();

    return () => {
        supabase.removeChannel(channel);
    };
}

// After a repair is completed (devices.closed_at), its chat is read-only, and the database deletes
// the messages this many days later. This is the only place that number is written in the app.
export const CHAT_RETENTION_DAYS = 30;

// The day the chat of a completed repair is deleted: closed_at plus CHAT_RETENTION_DAYS. Returns an ISO date-time.
export function chatDeletionDate(closedAt: string): string {
  const date = new Date(closedAt);
  date.setDate(date.getDate() + CHAT_RETENTION_DAYS);
  return date.toISOString();
}

// The devices that have a chat to show: the client's own, or the engineer's assigned ones (RLS decides).
// A completed device whose chat is older than CHAT_RETENTION_DAYS is left out: its messages are deleted,
// so there is nothing to open. The device itself stays in the database (the statistics need it),
// it only stops appearing in the chat list. Devices that are not completed (closed_at empty) always stay.
export async function getChatDevices(): Promise<Device[]> {
  const cutoff = new Date(Date.now() - CHAT_RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("devices")
    .select(DEVICE_COLUMNS)
    .or(`closed_at.is.null,closed_at.gt.${cutoff}`); // not completed, or completed less than 30 days ago
  // No ORDER BY here on purpose: sortChats() below decides the order of the list.

  if (error) throw error;
  return (data ?? []) as unknown as Device[];
}

// ---------- The order of the chat list ----------
// Active chats (closed_at empty) come first, then the completed ones.
// The two directions below are the only place that says "oldest first" or "newest first":
//   1 = ascending (oldest first), -1 = descending (newest first). To change an order, change one number.
const ACTIVE_ORDER = 1; // active chats: by the day the device came in (created_at), oldest first
const COMPLETED_ORDER = -1; // completed chats: by the day they were completed (closed_at), most recent first

// A date text as a number we can compare. (An unreadable date gives NaN, which the sort treats as "equal".)
const time = (iso: string) => Date.parse(iso);

// Puts the devices in chat-list order. It returns a new list and leaves the original as it is.
// If two chats are equal for the main rule, created_at decides; if that is equal too, the device id does,
// so the order is always the same for the same data.
export function sortChats(devices: Device[]): Device[] {
  return [...devices].sort((a, b) => {
    // 1. Active before completed.
    if (!a.closed_at && b.closed_at) return -1;
    if (a.closed_at && !b.closed_at) return 1;

    // 2. Two completed chats: by when they were completed.
    if (a.closed_at && b.closed_at) {
      const byClosed = (time(a.closed_at) - time(b.closed_at)) * COMPLETED_ORDER;
      if (byClosed) return byClosed;
    }

    // 3. Two active chats (and the tie-break for completed ones): by the day the device came in.
    const byCreated = (time(a.created_at) - time(b.created_at)) * ACTIVE_ORDER;
    if (byCreated) return byCreated;

    // 4. Still equal: by id, so the list never jumps around.
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}
