import { supabase } from "@/lib/supabase";

export type Condition = "Like new" | "Slightly used" | "Used" | "For parts";
export type Category = "Laptops" | "Phones" | "Tablets" | "Consoles";
export type ListingStatus = "Draft" | "Published" | "Reserved" | "Sold";

export type Listing = {
  id: string;
  title: string;
  category: Category;
  condition: Condition;
  price: number;
  description: string;
  picture_url: string | null;
  status: ListingStatus;
  buyer_id: string | null;
  reserved_at: string | null;
  sold_at: string | null;
  created_at: string;
};

export type SortOrder = "newest" | "price-asc" | "price-desc";

export type ShopFilters = {
  search?: string;
  categories?: Category[];
  conditions?: Condition[];
  minPrice?: number;
  maxPrice?: number;
  sort?: SortOrder;
};

export const CATEGORIES: Category[] = ["Laptops", "Phones", "Tablets", "Consoles"];
export const CONDITIONS: Condition[] = ["Like new", "Slightly used", "Used", "For parts"];

const COLUMNS =
  "id, title, category, condition, price, description, picture_url, status, buyer_id, reserved_at, sold_at, created_at";

// 1450 -> 1.450 RON
export function formatPrice(price: number) {
  return `${new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 2 }).format(price)} RON`;
}

// search + filter + sort (published) listings
export async function getShopListings(filters: ShopFilters = {}): Promise<Listing[]> {
  let query = supabase.from("listings").select(COLUMNS).eq("status", "Published");

  const words = (filters.search ?? "").replace(/[%,()*\\]/g, " ").trim();
  if (words) {
    query = query.or(`title.ilike.%${words}%,description.ilike.%${words}%`);
  }

  if (filters.categories && filters.categories.length > 0) {
    query = query.in("category", filters.categories);
  }

  if (filters.conditions && filters.conditions.length > 0) {
    query = query.in("condition", filters.conditions);
  }

  if (filters.minPrice !== undefined) {
    query = query.gte("price", filters.minPrice);
  }

  if (filters.maxPrice !== undefined) {
    query = query.lte("price", filters.maxPrice);
  }

  if (filters.sort === "price-asc") {
    query = query.order("price", { ascending: true });
  } else if (filters.sort === "price-desc") {
    query = query.order("price", { ascending: false });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Listing[];
}

export async function getListing(listingId: string): Promise<Listing | null> {
  const { data, error } = await supabase.from("listings").select(COLUMNS).eq("id", listingId).maybeSingle();
  if (error) throw error;
  return data as Listing | null;
}

// the devices the client reserved or bought
export async function getMyListings(): Promise<Listing[]> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return [];

  const { data, error } = await supabase
    .from("listings")
    .select(COLUMNS)
    .eq("buyer_id", auth.user.id)
    .order("reserved_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Listing[];
}

export async function reserveListing(listingId: string) {
  const { error } = await supabase.rpc("reserve_listing", { p_listing: listingId });
  if (error) throw error;
}

export async function cancelReservation(listingId: string) {
  const { error } = await supabase.rpc("cancel_reservation", { p_listing: listingId });
  if (error) throw error;
}

export async function payForListing(listingId: string) {
  const { error } = await supabase.rpc("pay_for_listing", { p_listing: listingId });
  if (error) throw error;
}