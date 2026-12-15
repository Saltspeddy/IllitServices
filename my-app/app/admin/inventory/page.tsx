"use client";

// DESIGN ONLY: the items below are sample data and the buttons do nothing yet.
// Saving, searching and filtering get connected here later.

import { useState } from "react";

const ITEMS = [
  { id: "p1", name: "iPhone 11 screen assembly", category: "Spare part", quantity: 6, price: "280.00" },
  { id: "p2", name: "iPhone 11 battery", category: "Spare part", quantity: 2, price: "120.00" },
  { id: "p3", name: "Laptop SSD 512 GB", category: "Spare part", quantity: 9, price: "210.00" },
  { id: "p4", name: "MacBook Air 2017 keyboard", category: "Spare part", quantity: 0, price: "340.00" },
  { id: "t1", name: "Precision screwdriver set", category: "Tool", quantity: 4, price: "95.00" },
  { id: "t2", name: "Hot air rework station", category: "Tool", quantity: 1, price: "650.00" },
  { id: "d1", name: "Refurbished Lenovo T480", category: "Refurbished device", quantity: 1, price: "1450.00" },
  { id: "d2", name: "Refurbished iPad 7th gen", category: "Refurbished device", quantity: 2, price: "890.00" },
];

const FILTERS = ["All", "Parts", "Tools", "Devices"];
const LOW_STOCK_AT = 3;

const fieldClass =
  "h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground " +
  "placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";

const primaryButton =
  "inline-flex h-11 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent " +
  "transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-accent focus-visible:ring-offset-2";

function AddItemModal({ onClose }: { onClose: () => void }) {
  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      {/* Panel — stop clicks from closing the modal */}
      <div
        className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-bold">Add item</h2>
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

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="item-name" className="text-sm font-medium">Name</label>
            <input id="item-name" className={fieldClass} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="item-category" className="text-sm font-medium">Category</label>
            <select id="item-category" className={fieldClass}>
              <option>Spare part</option>
              <option>Tool</option>
              <option>Refurbished device</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="item-quantity" className="text-sm font-medium">Quantity</label>
              <input id="item-quantity" type="number" min="0" className={fieldClass} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="item-price" className="text-sm font-medium">Price (RON)</label>
              <input id="item-price" type="number" min="0" step="0.01" className={fieldClass} />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="item-image" className="text-sm font-medium">Picture (optional)</label>
            <input
              id="item-image"
              type="file"
              accept="image/*"
              className="text-sm text-muted file:mr-3 file:h-10 file:rounded-lg file:border file:border-border file:bg-surface file:px-3 file:text-sm file:font-semibold file:text-foreground"
            />
          </div>
          <button type="button" className={primaryButton + " mt-2 h-12"}>
            Add item
          </button>
        </div>
      </div>
    </div>
  );
}

export default function InventoryPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const lowCount = ITEMS.filter((i) => i.quantity <= LOW_STOCK_AT).length;

  return (
    <div className="bg-soft-waves relative h-dvh overflow-hidden">
      {modalOpen && <AddItemModal onClose={() => setModalOpen(false)} />}

      <main className="relative h-full overflow-y-auto px-7 py-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Inventory</h1>
            <p className="mt-0.5 text-sm text-muted">Spare parts, tools and refurbished devices</p>
          </div>
          <button type="button" className={primaryButton} onClick={() => setModalOpen(true)}>
            Add item
          </button>
        </div>

        <p className="mt-4">
          <span className="rounded-full bg-in-repair-box px-3 py-1 text-xs font-semibold text-in-repair-text">
            {lowCount} items are low on stock
          </span>
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="w-full sm:max-w-xs">
            <label htmlFor="search" className="sr-only">Search items</label>
            <input id="search" type="search" placeholder="Search items" className={fieldClass} />
          </div>
          <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
            {FILTERS.map((f, i) => (
              <button
                key={f}
                type="button"
                aria-pressed={i === 0}
                className={
                  "h-11 rounded-lg border px-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent " +
                  (i === 0 ? "border-accent bg-accent-soft font-semibold" : "border-border text-muted")
                }
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="text-xs text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Item</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Quantity</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {ITEMS.map((item) => (
                <tr key={item.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div
                        aria-hidden="true"
                        className="flex h-10 w-10 items-center justify-center rounded-lg bg-border/40 text-xs font-semibold text-muted"
                      >
                        {item.name.charAt(0)}
                      </div>
                      <span className="font-medium">{item.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted">{item.category}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span>{item.quantity}</span>
                      {item.quantity <= LOW_STOCK_AT && (
                        <span className="rounded-full bg-in-repair-box px-2 py-0.5 text-xs font-semibold text-in-repair-text">
                          {item.quantity === 0 ? "Out of stock" : "Low stock"}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">{item.price} RON</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-4 text-sm font-semibold">
                      <button type="button" className="text-accent hover:underline">Edit</button>
                      <button type="button" className="text-muted hover:text-foreground">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
