import { supabase } from "@/lib/supabase";

export async function getHomePath(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return "/";

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  return profile?.role === "engineer" ? "/staff/queue" : "/client/devices";
}