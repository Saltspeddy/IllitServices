import { supabase } from "@/lib/supabase";

// What the Postgres function admin_statistics() returns (one JSON object).
export type Statistics = {
  repairs_this_month: number;
  avg_repair_days: number | null; // null when no repair has been finished yet
  revenue_this_month: number; // RON
  low_stock_items: number;
  monthly: { month: string; count: number }[]; // "Jun", "Jul", ... oldest first
  by_category: { label: string; count: number }[]; // most common first
  by_issue: { label: string; count: number }[];
  engineers: {
    id: string;
    full_name: string | null;
    joined_at: string | null; // profiles.created_at as an ISO date-time text, e.g. "2025-09-01T09:30:00+00:00"
    completed: number;
    avg_days: number | null;
    open_now: number;
  }[];
};

// Loads all the numbers for the admin statistics page in one call.
// The database function checks that the caller is the admin.
export async function getStatistics(months = 6): Promise<Statistics> {
  const { data, error } = await supabase.rpc("admin_statistics", { months });
  if (error) throw error;
  if (!data) throw new Error("The database returned no statistics.");
  return data as Statistics;
}
