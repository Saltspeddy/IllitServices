import { supabase } from "@/lib/supabase";

// Returns the home page for whoever is logged in: admin, engineer or client.
// Signed-out visitors go back to the login page ("/").
export async function getHomePath(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return "/";

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role === "admin") return "/admin/statistics";
  if (profile?.role === "engineer") return "/staff/queue";
  return "/client/devices"; // 'client' or anything unexpected
}
