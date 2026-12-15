import { supabase } from "@/lib/supabase";

// The three kinds of things the shop keeps in stock.
export type InventoryCategory = "Spare part" | "Tool" | "Refurbished device";
export const INVENTORY_CATEGORIES: InventoryCategory[] = ["Spare part", "Tool", "Refurbished device"];

export type InventoryItem = {
  id: string;
  name: string;
  category: InventoryCategory;
  quantity: number;
  price: number; // RON
  low_stock_threshold: number; // the item counts as "low on stock" when quantity is this number or less
  listing_id: string | null; // set when the database created this row from a shop listing, empty if added by hand
  created_at: string;
};

// What the add / edit form sends (everything except the id, the listing link and the date).
export type InventoryInput = Omit<InventoryItem, "id" | "listing_id" | "created_at">;

const COLUMNS = "id, name, category, quantity, price, low_stock_threshold, listing_id, created_at";

// The same rule the statistics page uses for "Low-stock items" (see admin_statistics in the database).
export function isLowStock(item: Pick<InventoryItem, "quantity" | "low_stock_threshold">): boolean {
  return item.quantity <= item.low_stock_threshold;
}

// Every item. The security rules only let the admin read the table.
export async function getInventory(): Promise<InventoryItem[]> {
  const { data, error } = await supabase.from("inventory_items").select(COLUMNS).order("name", { ascending: true });
  if (error) throw error;

  // numeric columns can arrive as text, so we turn them into numbers here
  return ((data ?? []) as unknown as InventoryItem[]).map((row) => ({
    ...row,
    quantity: Number(row.quantity),
    price: Number(row.price),
    low_stock_threshold: Number(row.low_stock_threshold),
  }));
}

export async function createItem(input: InventoryInput) {
  const { error } = await supabase.from("inventory_items").insert(input);
  if (error) throw error;
}

export async function updateItem(itemId: string, input: InventoryInput) {
  const { data, error } = await supabase.from("inventory_items").update(input).eq("id", itemId).select("id");
  if (error) throw error;
  // The security rules do not report an error when they block a change: they just change 0 rows.
  if (!data || data.length === 0) throw new Error("This item could not be changed. It may have been deleted.");
}

export async function deleteItem(itemId: string) {
  const { data, error } = await supabase.from("inventory_items").delete().eq("id", itemId).select("id");
  if (error) throw error;
  if (!data || data.length === 0) throw new Error("This item could not be deleted. It may already be gone.");
}
