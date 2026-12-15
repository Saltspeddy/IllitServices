// DESIGN ONLY: the search, filters and sorting are drawn but not connected yet.

import ProductCard from "@/components/ProductCard";
// import { PRODUCTS, formatPrice } from "./_products";

const fieldClass =
  "h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground " +
  "placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";

function CheckGroup({ legend, name, options }: { legend: string; name: string; options: string[] }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">{legend}</legend>
      <div className="mt-2 flex flex-col gap-2">
        {options.map((o) => (
          <label key={o} className="flex items-center gap-2 text-sm">
            <input type="checkbox" name={name} value={o} className="h-4 w-4 accent-accent" />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function ShopPage() {
  return (
    <main className="px-7 py-6">
      <h1 className="text-2xl font-bold">Shop</h1>
      <p className="mt-0.5 text-sm text-muted">
        Refurbished devices, cleaned, tested and repaired by our engineers.
      </p>

      <div className="mt-5 grid gap-6 lg:grid-cols-[220px_1fr]">
        <aside aria-label="Filters" className="flex h-fit flex-col gap-5 rounded-2xl border border-border bg-surface p-5">
          <CheckGroup legend="Category" name="category" options={["Laptops", "Phones", "Tablets", "Consoles"]} />
          <CheckGroup legend="Condition" name="condition" options={["Like new", "Good", "Fair"]} />
          <fieldset>
            <legend className="text-sm font-semibold">Price (RON)</legend>
            <div className="mt-2 flex items-center gap-2">
              <label htmlFor="price-min" className="sr-only">Minimum price</label>
              <input id="price-min" type="number" min="0" placeholder="Min" className={fieldClass} />
              <label htmlFor="price-max" className="sr-only">Maximum price</label>
              <input id="price-max" type="number" min="0" placeholder="Max" className={fieldClass} />
            </div>
          </fieldset>
        </aside>

        <section aria-label="Devices for sale">
          <div className="flex flex-wrap gap-3">
            <div className="w-full sm:max-w-sm sm:flex-1">
              <label htmlFor="shop-search" className="sr-only">Search devices</label>
              <input id="shop-search" type="search" placeholder="Search devices" className={fieldClass} />
            </div>
            <div>
              <label htmlFor="shop-sort" className="sr-only">Sort by</label>
              <select id="shop-sort" className={fieldClass}>
                <option>Newest first</option>
                <option>Price, low to high</option>
                <option>Price, high to low</option>
              </select>
            </div>
          </div>

          {/* { <p className="mt-3 text-sm text-muted">{PRODUCTS.length} devices</p>

          <ul className="mt-3 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
            {PRODUCTS.map((p) => (
              <li key={p.id}>
                <ProductCard
                  title={p.title}
                  price={formatPrice(p.price)}
                  category={p.category}
                  condition={p.condition}
                  href={`/client/shop/${p.id}`}
                />
              </li>
            ))}
          </ul> } */}
        </section>
      </div>
    </main>
  );
}
