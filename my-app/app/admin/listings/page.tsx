"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  CATEGORIES,
  CONDITIONS,
  MAX_PICTURES,
  allPictureUrls,
  checkPicture,
  createListing,
  formatPrice,
  getAllListings,
  listingPictureUrl,
  removeListingPictures,
  updateListing,
  uploadListingPictures,
  type AdminListing,
  type Category,
  type Condition,
  type ListingInput,
  type ListingStatus,
} from "@/lib/shop";
import PictureCarousel, { PicturePlaceholder } from "@/components/PictureCarousel";
import { formatDate } from "@/lib/format";
import { errorMessage } from "@/lib/errors";

// Full class names, so Tailwind can find them.
const STATUS_STYLE: Record<ListingStatus, string> = {
  Published: "bg-accent-soft text-foreground",
  Reserved: "bg-in-repair-box text-in-repair-text",
  Sold: "bg-ready-box text-ready-text",
  Draft: "bg-border/40 text-muted",
};

const fieldClass =
  "h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground " +
  "placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";

const primaryButton =
  "inline-flex h-11 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent " +
  "transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-60";

const secondaryButton =
  "inline-flex h-11 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-semibold " +
  "transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60";

// The form fields. The price is text while typing and becomes a number when saving.
type FormState = {
  title: string;
  category: Category | "";
  condition: Condition;
  price: string;
  description: string;
};

const EMPTY_FORM: FormState = { title: "", category: "", condition: "Like new", price: "", description: "" };

// The ways the admin can order the list of listings.
type SortOrder = "newest" | "oldest" | "price-asc" | "price-desc" | "title" | "status";

const SORT_OPTIONS: { value: SortOrder; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "price-asc", label: "Price, low to high" },
  { value: "price-desc", label: "Price, high to low" },
  { value: "title", label: "Title, A to Z" },
  { value: "status", label: "Status" },
];

// The order of the "Status" sort: the steps a listing goes through.
const STATUS_ORDER: Record<ListingStatus, number> = { Draft: 0, Published: 1, Reserved: 2, Sold: 3 };

// Says which of two listings comes first. A negative number means "a first".
// When two listings are equal for the chosen order, the newest one goes first.
function compareListings(a: AdminListing, b: AdminListing, sort: SortOrder): number {
  const byNewest = Date.parse(b.created_at) - Date.parse(a.created_at);

  switch (sort) {
    case "oldest":
      return -byNewest;
    case "price-asc":
      return a.price - b.price || byNewest;
    case "price-desc":
      return b.price - a.price || byNewest;
    case "title":
      return a.title.localeCompare(b.title, undefined, { sensitivity: "base", numeric: true }) || byNewest;
    case "status":
      return STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || byNewest;
    default:
      return byNewest;
  }
}

// A picture chosen in this form that is not uploaded yet. url is only a local preview.
type AddedPicture = { id: string; file: File; url: string };

// The real picture if there is one. The placeholder when there is none, or when the picture
// cannot be loaded (for example if its file was deleted). Use key={url} so a new url tries again.
function ListingPicture({ url, alt }: { url: string | null; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) return <PicturePlaceholder />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      onError={() => setFailed(true)}
      className="aspect-[4/3] w-full rounded-xl object-cover"
    />
  );
}

// The card a client sees in the shop. It is used for the preview next to the form.
function ShopCard({
  title,
  category,
  condition,
  price,
  description,
  pictureUrl,
}: {
  title: string;
  category: string;
  condition: string;
  price: string;
  description: string;
  pictureUrl: string | null;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-3">
      <ListingPicture key={pictureUrl ?? "none"} url={pictureUrl} alt="" />
      <div className="px-1 pb-1 pt-3">
        <div className="flex items-start justify-between gap-3">
          <div className="font-semibold">{title}</div>
          <div className="shrink-0 font-bold">{price}</div>
        </div>
        <div className="mt-0.5 text-xs text-muted">
          {category}, condition: {condition}
        </div>
        <p className="mt-2 line-clamp-2 text-sm text-muted">{description}</p>
      </div>
    </div>
  );
}

// Everything about a listing except its id, buyer and pictures, so we can send it back to the database.
// The pictures are left out on purpose: leaving them out means "keep them as they are".
function toInput(l: AdminListing, status: "Draft" | "Published"): ListingInput {
  return {
    title: l.title,
    category: l.category,
    condition: l.condition,
    price: l.price,
    description: l.description,
    status,
  };
}

export default function ListingsPage() {
  const [listings, setListings] = useState<AdminListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0); // +1 = load the listings again
  const [busyId, setBusyId] = useState<string | null>(null); // the listing being published / unpublished
  const [sort, setSort] = useState<SortOrder>("newest");

  // The form. editingId is null while we are adding a new listing.
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // The pictures in the form. The first one is the cover.
  const [originalPaths, setOriginalPaths] = useState<string[]>([]); // saved pictures when editing started
  const [keptPaths, setKeptPaths] = useState<string[]>([]); // the saved pictures we still want
  const [added, setAdded] = useState<AddedPicture[]>([]); // new pictures, not uploaded yet
  const [oldCover, setOldCover] = useState<string | null>(null); // cover of a listing saved before it had a picture list
  const [fileKey, setFileKey] = useState(0); // +1 = empty the file input

  const formRef = useRef<HTMLFormElement>(null);
  const formSectionRef = useRef<HTMLElement>(null);
  const addedRef = useRef<AddedPicture[]>([]); // always the latest "added", so we can free memory when leaving

  // Load every listing (the admin is allowed to see all of them).
  useEffect(() => {
    let cancelled = false;
    getAllListings()
      .then((list) => {
        if (!cancelled) setListings(list);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err, "Could not load the listings."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Keep addedRef up to date, and free the local previews when the page closes.
  useEffect(() => {
    addedRef.current = added;
  }, [added]);
  useEffect(() => {
    return () => {
      addedRef.current.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, []);

  const count = (s: ListingStatus) => listings.filter((l) => l.status === s).length;
  const sortedListings = [...listings].sort((a, b) => compareListings(a, b, sort)); // a copy, the loaded list stays as it is

  // What the form shows: the saved pictures we keep, then the new ones.
  const pictureItems = [
    ...keptPaths.map((path) => ({
      key: path,
      url: listingPictureUrl(path),
      remove: () => setKeptPaths((prev) => prev.filter((p) => p !== path)),
    })),
    ...added.map((a) => ({
      key: a.id,
      url: a.url,
      remove: () => {
        URL.revokeObjectURL(a.url);
        setAdded((prev) => prev.filter((x) => x.id !== a.id));
      },
    })),
  ];
  // Did the admin add or remove any picture? If not, saving leaves the pictures untouched.
  const picturesChanged = added.length > 0 || keptPaths.length !== originalPaths.length;
  const coverUrl = pictureItems[0]?.url ?? (picturesChanged ? null : oldCover);
  const picturesFull = pictureItems.length >= MAX_PICTURES;

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function resetForm() {
    added.forEach((p) => URL.revokeObjectURL(p.url));
    setForm(EMPTY_FORM);
    setEditingId(null);
    setOriginalPaths([]);
    setKeptPaths([]);
    setAdded([]);
    setOldCover(null);
    setFileKey((k) => k + 1);
    setFormError("");
  }

  function scrollToForm() {
    formSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function startNew() {
    resetForm();
    scrollToForm();
  }

  function startEdit(l: AdminListing) {
    resetForm();
    setEditingId(l.id);
    setOriginalPaths(l.picture_paths ?? []);
    setKeptPaths(l.picture_paths ?? []);
    setOldCover(l.picture_url);
    setForm({
      title: l.title,
      category: l.category,
      condition: l.condition,
      price: String(l.price),
      description: l.description,
    });
    setNotice("");
    scrollToForm();
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(e.target.files ?? []);
    setFileKey((k) => k + 1); // empty the input, so the same file can be chosen again
    setFormError("");
    if (chosen.length === 0) return;

    if (pictureItems.length + chosen.length > MAX_PICTURES) {
      setFormError(`A listing can have at most ${MAX_PICTURES} pictures.`);
      return;
    }
    for (const file of chosen) {
      const problem = checkPicture(file);
      if (problem) {
        setFormError(problem);
        return;
      }
    }

    setAdded((prev) => [
      ...prev,
      ...chosen.map((file) => ({ id: crypto.randomUUID(), file, url: URL.createObjectURL(file) })),
    ]);
  }

  // Saves the form as a Draft or as Published. Uploads the new pictures first.
  async function save(status: "Draft" | "Published") {
    if (!formRef.current?.reportValidity() || form.category === "") return;

    const price = Math.round(Number(form.price) * 100) / 100;
    if (!(price > 0)) {
      setFormError("The price must be more than 0.");
      return;
    }

    setSaving(true);
    setFormError("");
    setNotice("");

    // A new listing gets its id now, so its pictures can go in a folder with that name.
    const listingId = editingId ?? crypto.randomUUID();
    let uploaded: string[] = [];
    let saved = false;
    try {
      // 1. Upload the new pictures.
      uploaded = await uploadListingPictures(listingId, added.map((a) => a.file));

      // 2. Save the listing. The pictures are only sent if they changed (always for a new listing).
      const input: ListingInput = {
        title: form.title.trim(),
        category: form.category,
        condition: form.condition,
        price,
        description: form.description.trim(),
        status,
      };
      if (picturesChanged || !editingId) {
        const paths = [...keptPaths, ...uploaded];
        input.picture_paths = paths;
        input.picture_url = paths[0] ? listingPictureUrl(paths[0]) : null; // the first one is the cover
      }
      if (editingId) await updateListing(editingId, input);
      else await createListing(listingId, input);
      saved = true;

      // 3. The pictures the admin removed are no longer needed in Storage.
      const removed = originalPaths.filter((p) => !keptPaths.includes(p));
      await removeListingPictures(removed).catch(() => {});

      setNotice(
        `"${input.title}" was ${editingId ? "updated" : "added"} as ${status === "Published" ? "published" : "a draft"}.`
      );
      resetForm();
      setReloadKey((k) => k + 1);
    } catch (err) {
      // Saving failed: do not leave the files we just uploaded behind.
      if (!saved) await removeListingPictures(uploaded).catch(() => {});
      setFormError(errorMessage(err, "Could not save the listing."));
    } finally {
      setSaving(false);
    }
  }

  // Publish a draft, or take a published listing back to draft.
  async function togglePublished(l: AdminListing) {
    setBusyId(l.id);
    setError("");
    setNotice("");
    try {
      await updateListing(l.id, toInput(l, l.status === "Published" ? "Draft" : "Published"));
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(errorMessage(err, "Could not change the status of this listing."));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="bg-soft-waves min-h-screen">
      <div className="relative">
        <main className="px-7 py-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">Shop listings</h1>
              <p className="mt-0.5 text-sm text-muted">
                Refurbished devices for sale. {count("Published")} published, {count("Reserved")} reserved,{" "}
                {count("Sold")} sold, {count("Draft")} draft.
              </p>
            </div>
            <button type="button" onClick={startNew} className={primaryButton}>
              List a device
            </button>
          </div>

          <p role="status" className="mt-3 min-h-5 text-sm font-medium text-accent">
            {notice}
          </p>
          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}

          {loading && <p className="mt-3 text-sm text-muted">Loading listings...</p>}

          {!loading && !error && listings.length === 0 && (
            <p className="mt-3 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted">
              No listings yet.
            </p>
          )}

          {listings.length > 1 && (
            <div className="mt-3 flex justify-end">
              <div className="w-full sm:w-56">
                <label htmlFor="listing-sort" className="sr-only">Sort listings by</label>
                <select
                  id="listing-sort"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortOrder)}
                  className={fieldClass}
                >
                  {SORT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <ul className="mt-3 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
            {sortedListings.map((l) => {
              // Once a client reserved or bought it, it belongs to them and can no longer be changed here.
              const editable = l.status === "Draft" || l.status === "Published";
              return (
                <li key={l.id} className="rounded-2xl border border-border bg-surface p-3">
                  <PictureCarousel pictures={allPictureUrls(l)} alt={l.title} />
                  <div className="px-1 pb-1 pt-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="font-semibold">{l.title}</div>
                      <div className="shrink-0 font-bold">{formatPrice(l.price)}</div>
                    </div>
                    <div className="mt-0.5 text-xs text-muted">
                      {l.category}, condition: {l.condition}
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm text-muted">{l.description}</p>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <span className={"rounded-full px-3 py-1 text-xs font-semibold " + STATUS_STYLE[l.status]}>
                        {l.status}
                      </span>
                      {editable ? (
                        <div className="flex gap-4 text-sm font-semibold">
                          <button
                            type="button"
                            onClick={() => startEdit(l)}
                            aria-label={`Edit ${l.title}`}
                            className="text-accent hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={busyId === l.id}
                            onClick={() => togglePublished(l)}
                            className="text-muted hover:text-foreground disabled:opacity-60"
                          >
                            {l.status === "Published" ? "Unpublish" : "Publish"}
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted">
                          {l.status === "Sold"
                            ? `Sold on ${formatDate(l.sold_at)}`
                            : `Reserved on ${formatDate(l.reserved_at)}`}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* The "List a device" / "Edit listing" form, next to a preview of the shop card. */}
          <div className="mt-8 grid gap-3.5 lg:grid-cols-[1.4fr_1fr]">
            <section
              ref={formSectionRef}
              className="rounded-2xl border border-border bg-surface p-6"
              aria-labelledby="form-title"
            >
              <h2 id="form-title" className="text-xl font-bold">
                {editingId ? "Edit listing" : "List a device"}
              </h2>
              <form ref={formRef} onSubmit={(e) => e.preventDefault()} className="mt-5 flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="listing-title" className="text-sm font-medium">Title</label>
                  <input
                    id="listing-title"
                    required
                    maxLength={120}
                    placeholder="Refurbished Lenovo T480"
                    value={form.title}
                    onChange={(e) => setField("title", e.target.value)}
                    className={fieldClass}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="listing-category" className="text-sm font-medium">Category</label>
                    <select
                      id="listing-category"
                      required
                      value={form.category}
                      onChange={(e) => setField("category", e.target.value as Category)}
                      className={fieldClass}
                    >
                      <option value="" disabled>Choose a category</option>
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="listing-condition" className="text-sm font-medium">Condition</label>
                    <select
                      id="listing-condition"
                      value={form.condition}
                      onChange={(e) => setField("condition", e.target.value as Condition)}
                      className={fieldClass}
                    >
                      {CONDITIONS.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="listing-price" className="text-sm font-medium">Price (RON)</label>
                    <input
                      id="listing-price"
                      type="number"
                      required
                      min="0.01"
                      max="99999999.99"
                      step="0.01"
                      value={form.price}
                      onChange={(e) => setField("price", e.target.value)}
                      className={fieldClass}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="listing-description" className="text-sm font-medium">Description</label>
                  <textarea
                    id="listing-description"
                    rows={4}
                    placeholder="What was repaired or replaced, what is included, warranty"
                    value={form.description}
                    onChange={(e) => setField("description", e.target.value)}
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">Pictures</span>
                  <label
                    htmlFor="listing-photos"
                    className={
                      "flex h-28 flex-col items-center justify-center rounded-xl border-2 border-dashed border-border text-sm text-muted transition-colors focus-within:ring-2 focus-within:ring-accent " +
                      (picturesFull ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:border-accent")
                    }
                  >
                    <span className="font-semibold text-foreground">
                      {picturesFull ? "Maximum reached" : "Choose pictures"}
                    </span>
                    <span className="mt-0.5 text-xs">
                      JPG, PNG or WebP, up to 5 MB each. {pictureItems.length} of {MAX_PICTURES} added.
                    </span>
                    <input
                      key={fileKey}
                      id="listing-photos"
                      type="file"
                      multiple
                      disabled={picturesFull}
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>

                  {pictureItems.length > 0 && (
                    <>
                      <p className="mt-1 text-xs text-muted">The first picture is the cover shown in the shop.</p>
                      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                        {pictureItems.map((p, i) => (
                          <li key={p.key} className="relative">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={p.url}
                              alt={`Picture ${i + 1}`}
                              className="aspect-square w-full rounded-lg border border-border object-cover"
                            />
                            {i === 0 && (
                              <span className="absolute left-1 top-1 rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-on-accent">
                                Cover
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={p.remove}
                              aria-label={`Remove picture ${i + 1}`}
                              className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-base font-bold text-foreground hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                            >
                              <span aria-hidden="true">&times;</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>

                {formError && (
                  <p className="text-sm text-red-600" role="alert">
                    {formError}
                  </p>
                )}

                <div className="mt-2 flex flex-wrap gap-3">
                  <button type="button" disabled={saving} onClick={() => save("Draft")} className={secondaryButton}>
                    Save as draft
                  </button>
                  <button type="button" disabled={saving} onClick={() => save("Published")} className={primaryButton}>
                    {saving ? "Saving..." : "Publish listing"}
                  </button>
                  {editingId && (
                    <button type="button" disabled={saving} onClick={resetForm} className={secondaryButton}>
                      Cancel editing
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section aria-labelledby="preview-title">
              <h2 id="preview-title" className="text-sm font-semibold text-muted">
                How it looks in the shop
              </h2>
              <div className="mt-3 max-w-sm">
                <ShopCard
                  title={form.title || "Title of the device"}
                  category={form.category || "Category"}
                  condition={form.condition}
                  price={formatPrice(Number(form.price) || 0)}
                  description={form.description}
                  pictureUrl={coverUrl}
                />
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
