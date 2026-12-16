import { supabase } from "@/lib/supabase";

// The two roles the admin can give to someone. (The admin account itself cannot be changed here.)
export type UserRole = "client" | "engineer";

// One account found by the search.
export type FoundUser = {
  id: string;
  email: string;
  full_name: string | null;
  username: string | null;
  role: UserRole;
};

// Looks for confirmed accounts (not the admin) by email, full name or username. At most 10 come back.
// The database function returns nothing for fewer than 2 characters, and only answers the admin.
export async function findUsers(q: string): Promise<FoundUser[]> {
  const { data, error } = await supabase.rpc("admin_find_users", { q });
  if (error) throw error;
  return (data ?? []) as FoundUser[];
}

// Makes someone an engineer, or a client again.
// The database may refuse with a clear message, for example "Reassign this engineer's active devices first."
// We throw it as it is, so the page can show it.
export async function setUserRole(target: string, role: UserRole) {
  const { error } = await supabase.rpc("admin_set_role", { target, new_role: role });
  if (error) throw error;
}
