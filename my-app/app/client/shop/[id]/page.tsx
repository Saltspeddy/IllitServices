"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  cancelReservation,
  formatPrice,
  getListing,
  payForListing,
  reserveListing,
  type Listing,
} from "@/lib/shop";
import { errorMessage } from "@/lib/errors";

const primaryButton =
  "inline-flex h-12 items-center justify-center rounded-lg bg-accent px-6 text-sm font-semibold text-on-accent " +
  "transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-60";

const secondaryButton =
  "inline-flex h-12 items-center justify-center rounded-lg border border-border bg-surface px-6 text-sm font-semibold " +
  "transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60";

// One device from the shop: its details, and Reserve / Pay / Cancel depending on its status.
export default function ListingPage() {
  const { id } = useParams<{ id: string }>();

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false); // true while Reserve/Pay/Cancel is running
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0); // +1 = load the listing again

  useEffect(() => {
    async function load() {
      try {
        setListing(await getListing(id));
      } catch (err) {
        setError(errorMessage(err, "Could not load this device."));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, reloadKey]);

  // Runs one of the three actions, then shows its message and reloads the device.
  async function run(action: () => Promise<void>, doneMessage: string) {
    setWorking(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(doneMessage);
    } catch (err) {
      setError(errorMessage(err, "Something went wrong. Please try again."));
    }
    setReloadKey((k) => k + 1);
    setWorking(false);
  }

  if (loading) {
    return (
      <main className="px-7 py-6">
        <p className="text-sm text-muted">Loading device...</p>
      </main>
    );
  }

  // Not found, or reserved/bought by someone else (the security rules hide it from me).
  if (!listing) {
    return (
      <main className="px-7 py-6">
        <Link href="/client/shop" className="text-sm font-semibold text-accent hover:underline">
          &larr; Back to the shop
        </Link>
        <p className="mt-6 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted">
          This device is no longer available.
        </p>
      </main>
    );
  }

  return (
    <main className="px-7 py-6">
      <Link href="/client/shop" className="text-sm font-semibold text-accent hover:underline">
        &larr; Back to the shop
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {listing.picture_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={listing.picture_url}
            alt={listing.title}
            className="aspect-[4/3] w-full rounded-2xl border border-border object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex aspect-[4/3] items-center justify-center rounded-2xl border border-border bg-border/40 text-muted"
          >
            No picture
          </div>
        )}

        <section className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-6">
          <div>
            <h1 className="text-2xl font-bold">{listing.title}</h1>
            <p className="mt-1 text-sm text-muted">
              {listing.category}, condition: {listing.condition}
            </p>
          </div>

          <p className="text-2xl font-bold">{formatPrice(listing.price)}</p>

          {listing.description && <p className="text-sm text-muted whitespace-pre-wrap">{listing.description}</p>}

          <p role="status" className="min-h-5 text-sm font-medium text-accent">
            {notice}
          </p>
          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}

          {/* Available: anyone can reserve it. */}
          {listing.status === "Published" && (
            <button
              type="button"
              disabled={working}
              onClick={() => run(() => reserveListing(listing.id), "Reserved for you. You can pay for it now.")}
              className={primaryButton}
            >
              {working ? "Reserving..." : "Reserve"}
            </button>
          )}

          {/* Reserved by me (the security rules only show it to me if it is mine). */}
          {listing.status === "Reserved" && (
            <div className="flex flex-col gap-3">
              <p className="text-sm">
                This device is <span className="font-semibold">reserved for you</span>. Pay to complete the
                purchase, or cancel to give it back to the shop.
              </p>
              <button
                type="button"
                disabled={working}
                onClick={() =>
                  run(() => payForListing(listing.id), "Payment received. Your receipt is in your notifications.")
                }
                className={primaryButton}
              >
                {working ? "Paying..." : `Pay ${formatPrice(listing.price)}`}
              </button>
              <button
                type="button"
                disabled={working}
                onClick={() => run(() => cancelReservation(listing.id), "Reservation cancelled.")}
                className={secondaryButton}
              >
                Cancel reservation
              </button>
              <p className="text-xs text-muted">Online payment is simulated in this version.</p>
            </div>
          )}

          {/* Bought by me. */}
          {listing.status === "Sold" && (
            <p className="rounded-xl bg-ready-box px-4 py-3 text-sm font-semibold text-ready-text">
              You bought this device. The receipt is in your notifications.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}