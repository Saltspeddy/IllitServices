"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ProductCard from "@/components/ProductCard";
import {
  CATEGORIES,
  CONDITIONS,
  allPictureUrls,
  formatPrice,
  getMyListings,
  getShopListings,
  type Category,
  type Condition,
  type Listing,
  type SortOrder,
} from "@/lib/shop";
import { errorMessage } from "@/lib/errors";

const fieldClass =
  "h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground " +
  "placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";

function CheckGroup<T extends string>({
  legend,
  name,
  options,
  selected,
  onToggle,
}: {
  legend: string;
  name: string;
  options: T[];
  selected: T[];
  onToggle: (option: T) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">{legend}</legend>
      <div className="mt-2 flex flex-col gap-2">
        {options.map((o) => (
          <label key={o} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name={name}
              value={o}
              checked={selected.includes(o)}
              onChange={() => onToggle(o)}
              className="h-4 w-4 accent-accent"
            />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function toggle<T>(list: T[], option: T): T[] {
  return list.includes(option) ? list.filter((x) => x !== option) : [...list, option];
}

function toNumber(text: string): number | undefined {
  const n = Number(text);
  return text.trim() === "" || Number.isNaN(n) ? undefined : n;
}

export default function ShopPage() {
  const [search, setSearch] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [conditions, setConditions] = useState<Condition[]>([]);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState<SortOrder>("newest");

  const [listings, setListings] = useState<Listing[]>([]);
  const [reserved, setReserved] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const mine = await getMyListings();
        setReserved(mine.filter((l) => l.status === "Reserved"));
      } catch {
        setReserved([]);
      }
    }
    load();
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const data = await getShopListings({
          search,
          categories,
          conditions,
          minPrice: toNumber(minPrice),
          maxPrice: toNumber(maxPrice),
          sort,
        });
        setListings(data);
        setError("");
      } catch (err) {
        setError(errorMessage(err, "Could not load the shop."));
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [search, categories, conditions, minPrice, maxPrice, sort]);

  return (
    <div className="bg-soft-waves min-h-screen">
  <div className="relative"> {/* your content sits above the ::before layer */}
    <main className="px-7 py-6">
      <h1 className="text-2xl font-bold">Shop</h1>
      <p className="mt-0.5 text-sm text-muted">
        Refurbished devices, cleaned, tested and repaired by our engineers.
      </p>

      {reserved.length > 0 && (
        <div className="mt-4 rounded-2xl border border-accent bg-accent-soft p-4 text-sm">
          <span className="font-semibold">You have reserved: </span>
          {reserved.map((l, i) => (
            <span key={l.id}>
              {i > 0 && ", "}
              <Link href={`/client/shop/${l.id}`} className="font-semibold text-accent hover:underline">
                {l.title}
              </Link>
            </span>
          ))}
          . Open it to pay or cancel.
        </div>
      )}

      <div className="mt-5 grid gap-6 lg:grid-cols-[220px_1fr]">
        <aside aria-label="Filters" className="flex h-fit flex-col gap-5 rounded-2xl border border-border bg-surface p-5">
          <CheckGroup
            legend="Category"
            name="category"
            options={CATEGORIES}
            selected={categories}
            onToggle={(o) => setCategories((prev) => toggle(prev, o))}
          />
          <CheckGroup
            legend="Condition"
            name="condition"
            options={CONDITIONS}
            selected={conditions}
            onToggle={(o) => setConditions((prev) => toggle(prev, o))}
          />
          <fieldset>
            <legend className="text-sm font-semibold">Price (RON)</legend>
            <div className="mt-2 flex items-center gap-2">
              <label htmlFor="price-min" className="sr-only">Minimum price</label>
              <input
                id="price-min"
                type="number"
                min="0"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className={fieldClass}
              />
              <label htmlFor="price-max" className="sr-only">Maximum price</label>
              <input
                id="price-max"
                type="number"
                min="0"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className={fieldClass}
              />
            </div>
          </fieldset>
        </aside>

        <section aria-label="Devices for sale">
          <div className="flex flex-wrap gap-3">
            <div className="w-full sm:max-w-sm sm:flex-1">
              <label htmlFor="shop-search" className="sr-only">Search devices</label>
              <input
                id="shop-search"
                type="search"
                placeholder="Search devices"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="shop-sort" className="sr-only">Sort by</label>
              <select
                id="shop-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOrder)}
                className={fieldClass}
              >
                <option value="newest">Newest first</option>
                <option value="price-asc">Price, low to high</option>
                <option value="price-desc">Price, high to low</option>
              </select>
            </div>
          </div>

          {error && (
            <p className="mt-3 text-sm text-red-600" role="alert">
              {error}
            </p>
          )}

          {loading ? (
            <p className="mt-3 text-sm text-muted">Loading devices...</p>
          ) : (
            <p className="mt-3 text-sm text-muted" aria-live="polite">
              {listings.length === 1 ? "1 device" : `${listings.length} devices`}
            </p>
          )}

          {!loading && !error && listings.length === 0 && (
            <p className="mt-3 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted">
              No devices match these filters.
            </p>
          )}

          <ul className="mt-3 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
            {listings.map((l) => (
              <li key={l.id}>
                <ProductCard
                  title={l.title}
                  price={formatPrice(l.price)}
                  category={l.category}
                  condition={l.condition}
                  images={allPictureUrls(l)}
                  href={`/client/shop/${l.id}`}
                />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
    </div>
    </div>
  );
}