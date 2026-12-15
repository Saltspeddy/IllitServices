"use client";

import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import {
  INVENTORY_CATEGORIES,
  createItem,
  deleteItem,
  getInventory,
  isLowStock,
  updateItem,
  type InventoryCategory,
  type InventoryItem,
} from "@/lib/inventory";
import { formatPrice } from "@/lib/shop";
import { errorMessage } from "@/lib/errors";

// The filter buttons. category null = show everything.
const FILTERS: { label: string; category: InventoryCategory | null }[] = [
  { label: "All", category: null },
  { label: "Parts", category: "Spare part" },
  { label: "Tools", category: "Tool" },
  { label: "Devices", category: "Refurbished device" },
];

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

// The dark backdrop and the white panel that every pop-up uses. Esc and a click outside close it.
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    /* Backdrop */
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      {/* Panel: a click inside must not close the pop-up */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 id="modal-title" className="text-xl font-bold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-label="Close"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// The form to add a new item, or to edit one (when "item" is given).
function ItemModal({
  item,
  onClose,
  onSaved,
}: {
  item: InventoryItem | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  // The numbers are text while typing and become numbers when saving.
  const [name, setName] = useState(item?.name ?? "");
  const [category, setCategory] = useState<InventoryCategory>(item?.category ?? "Spare part");
  const [quantity, setQuantity] = useState(item ? String(item.quantity) : "");
  const [price, setPrice] = useState(item ? String(item.price) : "");
  const [threshold, setThreshold] = useState(item ? String(item.low_stock_threshold) : "3");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const nameRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    nameRef.current?.focus(); // start typing right away
  }, []);

  async function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();

    const input = {
      name: name.trim(),
      category,
      quantity: Number(quantity),
      price: Math.round(Number(price) * 100) / 100,
      low_stock_threshold: Number(threshold),
    };

    if (!Number.isInteger(input.quantity) || input.quantity < 0 || !Number.isInteger(input.low_stock_threshold) || input.low_stock_threshold < 0) {
      setError("Quantity and the low-stock level must be whole numbers, 0 or more.");
      return;
    }
    if (!(input.price >= 0)) {
      setError("The price cannot be negative.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      if (item) await updateItem(item.id, input);
      else await createItem(input);
      onSaved(`"${input.name}" was ${item ? "updated" : "added"}.`);
    } catch (err) {
      setError(errorMessage(err, "Could not save the item."));
      setSaving(false);
    }
  }

  return (
    <Modal title={item ? "Edit item" : "Add item"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="item-name" className="text-sm font-medium">Name</label>
          <input
            id="item-name"
            ref={nameRef}
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={fieldClass}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="item-category" className="text-sm font-medium">Category</label>
          <select
            id="item-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as InventoryCategory)}
            className={fieldClass}
          >
            {INVENTORY_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="item-quantity" className="text-sm font-medium">Quantity</label>
            <input
              id="item-quantity"
              type="number"
              required
              min="0"
              step="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className={fieldClass}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="item-price" className="text-sm font-medium">Price (RON)</label>
            <input
              id="item-price"
              type="number"
              required
              min="0"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className={fieldClass}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="item-threshold" className="text-sm font-medium">Low on stock at or below</label>
          <input
            id="item-threshold"
            type="number"
            required
            min="0"
            step="1"
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            className={fieldClass}
          />
        </div>

        {error && (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={saving} className={primaryButton + " mt-2 h-12"}>
          {saving ? "Saving..." : item ? "Save changes" : "Add item"}
        </button>
      </form>
    </Modal>
  );
}

// Asks "are you sure?" before an item is deleted for good.
function DeleteModal({
  item,
  onClose,
  onDeleted,
}: {
  item: InventoryItem;
  onClose: () => void;
  onDeleted: (message: string) => void;
}) {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    setWorking(true);
    setError("");
    try {
      await deleteItem(item.id);
      onDeleted(`"${item.name}" was deleted.`);
    } catch (err) {
      setError(errorMessage(err, "Could not delete the item."));
      setWorking(false);
    }
  }

  return (
    <Modal title="Delete item" onClose={onClose}>
      <p className="text-sm">
        Delete <span className="font-semibold">{item.name}</span> from the inventory? This cannot be undone.
      </p>
      {error && (
        <p className="mt-3 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" onClick={onClose} disabled={working} className={secondaryButton}>
          Cancel
        </button>
        <button type="button" onClick={handleDelete} disabled={working} className={secondaryButton + " text-red-600"}>
          {working ? "Deleting..." : "Delete"}
        </button>
      </div>
    </Modal>
  );
}

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0); // +1 = load the items again

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<InventoryCategory | null>(null); // null = All

  // Which pop-up is open: adding, editing one item, or confirming a delete.
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [deleting, setDeleting] = useState<InventoryItem | null>(null);

  // Load every item when the page opens, and again after a change.
  useEffect(() => {
    let cancelled = false;
    getInventory()
      .then((list) => {
        if (!cancelled) {
          setItems(list);
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err, "Could not load the inventory."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function closeModals() {
    setAdding(false);
    setEditing(null);
    setDeleting(null);
  }

  // Called when a pop-up saved or deleted something: close it, say what happened, reload the list.
  function handleChanged(message: string) {
    closeModals();
    setNotice(message);
    setReloadKey((k) => k + 1);
  }

  const lowCount = items.filter(isLowStock).length;

  const words = search.trim().toLowerCase();
  const visible = items.filter(
    (i) => (filter === null || i.category === filter) && i.name.toLowerCase().includes(words)
  );

  return (
    <div className="bg-soft-waves relative h-dvh overflow-hidden">
      {adding && <ItemModal item={null} onClose={closeModals} onSaved={handleChanged} />}
      {editing && <ItemModal item={editing} onClose={closeModals} onSaved={handleChanged} />}
      {deleting && <DeleteModal item={deleting} onClose={closeModals} onDeleted={handleChanged} />}

      {/* A column: the top part keeps its height, the table below takes the rest and scrolls on its own. */}
      <main className="relative flex h-full flex-col overflow-y-auto px-7 py-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Inventory</h1>
            <p className="mt-0.5 text-sm text-muted">Spare parts, tools and refurbished devices</p>
          </div>
          <button type="button" className={primaryButton} onClick={() => setAdding(true)}>
            Add item
          </button>
        </div>

        {lowCount > 0 && (
          <p className="mt-4">
            <span className="rounded-full bg-in-repair-box px-3 py-1 text-xs font-semibold text-in-repair-text">
              {lowCount === 1 ? "1 item is low on stock" : `${lowCount} items are low on stock`}
            </span>
          </p>
        )}

        <p role="status" className="mt-3 min-h-5 text-sm font-medium text-accent">
          {notice}
        </p>
        {error && (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-3">
          <div className="w-full sm:max-w-xs">
            <label htmlFor="search" className="sr-only">Search items</label>
            <input
              id="search"
              type="search"
              placeholder="Search items"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={fieldClass}
            />
          </div>
          <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
            {FILTERS.map((f) => {
              const active = filter === f.category;
              return (
                <button
                  key={f.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(f.category)}
                  className={
                    "h-11 rounded-lg border px-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent " +
                    (active ? "border-accent bg-accent-soft font-semibold" : "border-border text-muted")
                  }
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {loading && <p className="mt-5 text-sm text-muted">Loading inventory...</p>}

        {!loading && !error && items.length === 0 && (
          <p className="mt-5 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted">
            No items yet. Use &quot;Add item&quot; to add the first one.
          </p>
        )}

        {!loading && items.length > 0 && (
          <div className="mt-5 min-h-48 flex-1 overflow-auto rounded-2xl border border-border bg-surface">
            <table className="w-full min-w-[680px] text-left text-sm">
              {/* The headings stay at the top while the rows scroll under them. */}
              <thead className="text-xs text-muted [&_th]:sticky [&_th]:top-0 [&_th]:z-10 [&_th]:bg-surface [&_th]:shadow-[inset_0_-1px_0_0_var(--border)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Item</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Quantity</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {visible.length === 0 && (
                  <tr className="border-t border-border">
                    <td colSpan={5} className="px-4 py-6 text-center text-muted">
                      No items match your search.
                    </td>
                  </tr>
                )}
                {visible.map((item) => (
                  <tr key={item.id} className="border-t border-border">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div
                          aria-hidden="true"
                          className="flex h-10 w-10 items-center justify-center rounded-lg bg-border/40 text-xs font-semibold text-muted"
                        >
                          {item.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium">{item.name}</div>
                          {/* Rows made automatically from a shop listing follow that listing's name and price. */}
                          {item.listing_id && <div className="text-xs text-muted">From shop listing</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted">{item.category}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span>{item.quantity}</span>
                        {isLowStock(item) && (
                          <span className="rounded-full bg-in-repair-box px-2 py-0.5 text-xs font-semibold text-in-repair-text">
                            {item.quantity === 0 ? "Out of stock" : "Low stock"}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">{formatPrice(item.price)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-4 text-sm font-semibold">
                        <button
                          type="button"
                          onClick={() => setEditing(item)}
                          aria-label={`Edit ${item.name}`}
                          className="text-accent hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(item)}
                          aria-label={`Delete ${item.name}`}
                          className="text-muted hover:text-foreground"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
