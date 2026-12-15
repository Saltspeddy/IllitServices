// DESIGN ONLY: the listings below are sample data and the buttons do nothing yet.
// Loading, saving, publishing and picture upload get connected here later.

type Status = "Published" | "Draft" | "Reserved";

type Listing = {
  id: string;
  title: string;
  condition: string;
  price: string;
  description: string;
  status: Status;
};

const LISTINGS: Listing[] = [
  {
    id: "l1",
    title: "Refurbished Lenovo T480",
    condition: "Like new",
    price: "1,450 RON",
    description: "14 inch business laptop, new SSD and battery, cleaned and tested. 6 months warranty.",
    status: "Published",
  },
  {
    id: "l2",
    title: "Refurbished iPad 7th gen",
    condition: "Slightly used",
    price: "890 RON",
    description: "32 GB, screen replaced, battery at 92 percent. Charger included.",
    status: "Published",
  },
  {
    id: "l3",
    title: "Dell Latitude 5490",
    condition: "Slightly used",
    price: "1,200 RON",
    description: "Reserved by a client, waiting for payment.",
    status: "Reserved",
  },
  {
    id: "l4",
    title: "Samsung Galaxy S9",
    condition: "Used",
    price: "520 RON",
    description: "Small scratches on the frame. Still being tested before it goes online.",
    status: "Draft",
  },
];

// Full class names, so Tailwind can find them.
const STATUS_STYLE: Record<Status, string> = {
  Published: "bg-accent-soft text-foreground",
  Reserved: "bg-in-repair-box text-in-repair-text",
  Draft: "bg-border/40 text-muted",
};

const fieldClass =
  "h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground " +
  "placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";

const primaryButton =
  "inline-flex h-11 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent " +
  "transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-accent focus-visible:ring-offset-2";

const secondaryButton =
  "inline-flex h-11 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-semibold " +
  "transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

function PicturePlaceholder() {
  return (
    <div
      aria-hidden="true"
      className="flex aspect-[4/3] items-center justify-center rounded-xl bg-border/40 text-muted"
    >
      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="9" cy="10" r="1.5" />
        <path d="M21 16l-5-5-8 8" />
      </svg>
    </div>
  );
}

// The card a client sees in the shop. It is used for the preview next to the form.
function ShopCard({ title, condition, price, description }: Omit<Listing, "id" | "status">) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-3">
      <PicturePlaceholder />
      <div className="px-1 pb-1 pt-3">
        <div className="flex items-start justify-between gap-3">
          <div className="font-semibold">{title}</div>
          <div className="shrink-0 font-bold">{price}</div>
        </div>
        <div className="mt-0.5 text-xs text-muted">Condition: {condition}</div>
        <p className="mt-2 line-clamp-2 text-sm text-muted">{description}</p>
      </div>
    </div>
  );
}

export default function ListingsPage() {
  const count = (s: Status) => LISTINGS.filter((l) => l.status === s).length;

  return (
  <div className="bg-soft-waves relative h-dvh overflow-hidden">
    <main className="relative h-full overflow-y-auto px-7 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Shop listings</h1>
          <p className="mt-0.5 text-sm text-muted">
            Refurbished devices for sale. {count("Published")} published, {count("Reserved")} reserved,{" "}
            {count("Draft")} draft.
          </p>
        </div>
        <button type="button" className={primaryButton}>
          List a device
        </button>
      </div>

      <ul className="mt-5 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
        {LISTINGS.map((l) => (
          <li key={l.id} className="rounded-2xl border border-border bg-surface p-3">
            <PicturePlaceholder />
            <div className="px-1 pb-1 pt-3">
              <div className="flex items-start justify-between gap-3">
                <div className="font-semibold">{l.title}</div>
                <div className="shrink-0 font-bold">{l.price}</div>
              </div>
              <div className="mt-0.5 text-xs text-muted">Condition: {l.condition}</div>
              <p className="mt-2 line-clamp-2 text-sm text-muted">{l.description}</p>

              <div className="mt-3 flex items-center justify-between gap-3">
                <span className={"rounded-full px-3 py-1 text-xs font-semibold " + STATUS_STYLE[l.status]}>
                  {l.status}
                </span>
                <div className="flex gap-4 text-sm font-semibold">
                  <button type="button" className="text-accent hover:underline">Edit</button>
                  <button type="button" className="text-muted hover:text-foreground">
                    {l.status === "Published" ? "Unpublish" : "Publish"}
                  </button>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {/* How the "List a device" form looks, next to a preview of the shop card. */}
      <div className="mt-8 grid gap-3.5 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-border bg-surface p-6" aria-labelledby="form-title">
          <h2 id="form-title" className="text-xl font-bold">List a device</h2>
          <div className="mt-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="listing-title" className="text-sm font-medium">Title</label>
              <input id="listing-title" placeholder="Refurbished Lenovo T480" className={fieldClass} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="listing-condition" className="text-sm font-medium">Condition</label>
                <select id="listing-condition" className={fieldClass}>
                  <option>Like new</option>
                  <option>Slightly used</option>
                  <option>Used</option>
                  <option>For parts</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="listing-price" className="text-sm font-medium">Price (RON)</label>
                <input id="listing-price" type="number" min="0" step="0.01" className={fieldClass} />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="listing-description" className="text-sm font-medium">Description</label>
              <textarea
                id="listing-description"
                rows={4}
                placeholder="What was repaired or replaced, what is included, warranty"
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Pictures</span>
              <label
                htmlFor="listing-photos"
                className="flex h-28 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border text-sm text-muted transition-colors focus-within:ring-2 focus-within:ring-accent hover:border-accent"
              >
                <span className="font-semibold text-foreground">Choose pictures</span>
                <span className="mt-0.5 text-xs">JPG or PNG, you can select several</span>
                <input id="listing-photos" type="file" accept="image/*" multiple className="sr-only" />
              </label>
            </div>

            <div className="mt-2 flex flex-wrap gap-3">
              <button type="button" className={secondaryButton}>Save as draft</button>
              <button type="button" className={primaryButton}>Publish listing</button>
            </div>
          </div>
        </section>

        <section aria-labelledby="preview-title">
          <h2 id="preview-title" className="text-sm font-semibold text-muted">
            How it looks in the shop
          </h2>
          <div className="mt-3 max-w-sm">
            <ShopCard
              title="Refurbished Lenovo T480"
              condition="Like new"
              price="1,450 RON"
              description="14 inch business laptop, new SSD and battery, cleaned and tested. 6 months warranty."
            />
          </div>
        </section>
      </div>
    </main>
    </div>
  );
}
