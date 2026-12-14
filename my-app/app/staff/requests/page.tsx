"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { acceptRequest, getIncomingRequests, type EngineerDevice } from "@/lib/requests";
import { formatSlot } from "@/lib/schedule";
import { errorMessage } from "@/lib/errors";

export default function RequestsPage() {
  const [requests, setRequests] = useState<EngineerDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [acceptingId, setAcceptingId] = useState<string | null>(null);

  // Load the requests waiting for this engineer when the page opens.
  useEffect(() => {
    let ignore = false;
    getIncomingRequests()
      .then((list) => {
        if (!ignore) setRequests(list);
      })
      .catch((err) => {
        if (!ignore) setError(errorMessage(err, "Could not load requests."));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  async function handleAccept(r: EngineerDevice) {
    setAcceptingId(r.id);
    setError(null);
    try {
      await acceptRequest(r.id);
      // Remove it from this list: it now lives in "My queue".
      setRequests((prev) => prev.filter((x) => x.id !== r.id));
      setNotice(`${r.name} was added to your queue. The client was notified.`);
    } catch (err) {
      setNotice("");
      setError(errorMessage(err, "Could not accept this request."));
    }
    setAcceptingId(null);
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Incoming requests</h1>
          <p className="mt-0.5 text-sm text-muted">
            Devices clients assigned to you. Accept one to add it to your queue.
          </p>
        </div>
        <Link href="/staff/queue" className="text-sm font-semibold text-accent hover:underline">
          Go to my queue
        </Link>
      </div>

      <p role="status" className="mt-3 min-h-5 text-sm font-medium text-accent">
        {notice}
      </p>
      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      {loading && <p className="mt-4 text-sm text-muted">Loading requests...</p>}

      {!loading && !error && requests.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted">
          No new requests right now.
        </p>
      )}

      <ul className="mt-4 flex flex-col gap-3">
        {requests.map((r) => (
          <li
            key={r.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4"
          >
            <div className="min-w-0">
              <div className="font-semibold">{r.name}</div>
              <div className="text-sm text-muted">{r.problem ?? "No description"}</div>
              <div className="mt-2 flex flex-wrap gap-x-4 text-xs text-muted">
                <span>Client: {r.client?.full_name ?? "Unknown client"}</span>
                <span>Drop-off: {r.slot_start ? formatSlot(r.slot_start) : "Not scheduled yet"}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleAccept(r)}
              disabled={acceptingId !== null}
              className="h-11 rounded-lg bg-accent px-5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-60"
            >
              {acceptingId === r.id ? "Accepting..." : "Accept"}
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
