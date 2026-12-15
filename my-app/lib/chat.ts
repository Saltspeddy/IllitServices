import { supabase } from "@/lib/supabase"; 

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