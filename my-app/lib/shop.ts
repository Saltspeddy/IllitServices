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
export async function getShopListings(filters: ShopFilters = {}): Promise<ListingDetail[]> {
  // DETAIL_COLUMNS: the cards also need the list of pictures, to show arrows and dots.
  let query = supabase.from("listings").select(DETAIL_COLUMNS).eq("status", "Published");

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
  return (data ?? []) as unknown as ListingDetail[];
}

// One listing with all its pictures (for the product page). The security rules decide who may see it.
export async function getListing(listingId: string): Promise<ListingDetail | null> {
  const { data, error } = await supabase.from("listings").select(DETAIL_COLUMNS).eq("id", listingId).maybeSingle();
  if (error) throw error;
  return data as unknown as ListingDetail | null;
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

// ---------- Admin: manage the listings ----------
// The security rules ("admin manages listings") only let the admin do the things below.

// What the admin form sends. A new or edited listing is always saved as a Draft or as Published.
// The two picture fields are only sent when the pictures were changed. Left out = stays as it is.
export type ListingInput = {
  title: string;
  category: Category;
  condition: Condition;
  price: number;
  description: string;
  status: "Draft" | "Published";
  picture_paths?: string[]; // the files in Storage, e.g. "<listing id>/<random>.jpg". The first one is the cover.
  picture_url?: string | null; // public address of the cover picture (the shop cards show this one)
};

// A listing with the list of all its pictures. Only the product page and the admin ask for it.
// (The shop list does not ask for picture_paths, it only shows the cover.)
export type ListingDetail = Listing & { picture_paths: string[] };
export type AdminListing = ListingDetail;

const DETAIL_COLUMNS = COLUMNS + ", picture_paths";

// Every listing, whatever its status (the admin is allowed to see all of them).
export async function getAllListings(): Promise<AdminListing[]> {
  const { data, error } = await supabase
    .from("listings")
    .select(DETAIL_COLUMNS)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as unknown as AdminListing[];
}

// The id is chosen by the page, so the pictures can be uploaded into the listing's folder first.
export async function createListing(listingId: string, input: ListingInput) {
  const { error } = await supabase.from("listings").insert({ id: listingId, ...input });
  if (error) throw error;
}

// Only Draft and Published listings can be edited. A Reserved or Sold one belongs to a buyer,
// and the database refuses to turn it back into a draft.
export async function updateListing(listingId: string, input: ListingInput) {
  const { data, error } = await supabase
    .from("listings")
    .update(input)
    .eq("id", listingId)
    .in("status", ["Draft", "Published"])
    .select("id");

  if (error) throw error;
  // 0 rows changed: a client reserved it in the meantime (or the rules blocked it)
  if (!data || data.length === 0) {
    throw new Error("This listing was reserved or sold in the meantime, so it can no longer be edited.");
  }
}

// ---------- Pictures (Supabase Storage) ----------

// A public bucket just for the shop. (device-pictures is a different, private bucket with repair photos.)
export const PICTURE_BUCKET = "listing-pictures";
export const MAX_PICTURES = 5; // per listing
export const MAX_PICTURE_BYTES = 5 * 1024 * 1024; // 5 MB each

// The picture types we accept, and the file ending we give each one.
const PICTURE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// Returns a message if the file is not allowed, or null if it is fine.
export function checkPicture(file: File): string | null {
  if (!PICTURE_TYPES[file.type]) return `${file.name} is not a JPG, PNG or WebP picture.`;
  if (file.size > MAX_PICTURE_BYTES) return `${file.name} is bigger than 5 MB.`;
  return null;
}

// The public address of a stored picture, from its path.
export function listingPictureUrl(path: string): string {
  return supabase.storage.from(PICTURE_BUCKET).getPublicUrl(path).data.publicUrl;
}

// Uploads the pictures into the listing's folder: "<listing id>/<random name>.jpg".
// Returns the paths of the uploaded files. If one upload fails, the ones already done are removed.
export async function uploadListingPictures(listingId: string, files: File[]): Promise<string[]> {
  const paths: string[] = [];
  for (const file of files) {
    const problem = checkPicture(file);
    if (problem) {
      await removeListingPictures(paths); // do not leave half of the pictures behind
      throw new Error(problem);
    }

    const path = `${listingId}/${crypto.randomUUID()}.${PICTURE_TYPES[file.type]}`;
    const { error } = await supabase.storage.from(PICTURE_BUCKET).upload(path, file, {
      contentType: file.type,
      cacheControl: "31536000", // the name never changes, so browsers may keep it for a year
    });
    if (error) {
      await removeListingPictures(paths);
      throw error;
    }
    paths.push(path);
  }
  return paths;
}

// All the pictures of a listing, as public addresses, cover first.
// A listing saved before it had a picture list only has picture_url, so we use that one.
export function allPictureUrls(l: { picture_paths?: string[] | null; picture_url: string | null }): string[] {
  if (l.picture_paths && l.picture_paths.length > 0) return l.picture_paths.map(listingPictureUrl);
  return l.picture_url ? [l.picture_url] : [];
}

// Deletes files from Storage. A failure here is ignored: it only leaves an unused file behind.
export async function removeListingPictures(paths: string[]) {
  if (paths.length === 0) return;
  await supabase.storage.from(PICTURE_BUCKET).remove(paths);
}
