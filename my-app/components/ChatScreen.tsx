"use client";

import { Fragment, useEffect, useState } from "react";
import ChatPanel from "@/components/ChatPanel";
import StatusBadge from "@/components/StatusBadge";
import { CHAT_RETENTION_DAYS, getChatDevices, sortChats } from "@/lib/chat";
import type { Device } from "@/lib/devices";
import { errorMessage } from "@/lib/errors";

export default function ChatScreen({ role }: { role: "client" | "engineer" }) {
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load the conversations: my devices, without the completed ones whose chat is already deleted.
  // RLS returns the client's own devices, or the engineer's assigned ones.
  // The list is loaded again whenever the user comes back to this browser tab, so a chat that
  // expired while the page was open disappears without a manual reload.
  useEffect(() => {
    let cancelled = false; // becomes true when the page is closed

    async function load(firstLoad: boolean) {
      try {
        // Put the chats in order once, here. The list is only re-ordered when the devices are loaded again,
        // never when a message arrives (messages do not touch this list).
        const list = sortChats(await getChatDevices());
        if (cancelled) return;
        setDevices(list);
        // Until someone picks a conversation, the first one is open. (A pure update: it only fills an empty choice.)
        // The choice is kept by device id, so the same chat stays open even if the list is re-ordered.
        setSelectedId((current) => current ?? list[0]?.id ?? null);
      } catch (err) {
        // A failed refresh keeps the list we already have. Only the first load shows an error.
        if (firstLoad && !cancelled) setError(errorMessage(err, "Could not load your devices."));
      } finally {
        if (firstLoad && !cancelled) setLoading(false);
      }
    }

    load(true);
    const refresh = () => load(false);
    window.addEventListener("focus", refresh);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", refresh);
    };
  }, []);

  // The open conversation. If a choice was made but its device is no longer in the list (its chat expired),
  // nothing is open any more: the choice counts as cleared and the right side says so.
  const selected = devices.find((d) => d.id === selectedId);
  const chatGone = selectedId !== null && !selected;

  // the name of the person on the other side of the chat.
  function otherName(d: Device) {
    const person = role === "client" ? d.engineer : d.client;
    return person?.full_name ?? (role === "client" ? "your engineer" : "the client");
  }

  // the search box filters by device name or by the other person's name.
  const query = search.trim().toLowerCase();
  const shown = query
    ? devices.filter((d) => `${d.name} ${otherName(d)}`.toLowerCase().includes(query))
    : devices;

  // The thin "Completed" line goes above the first completed chat, but only if active chats come before it.
  const firstCompletedId = shown.find((d) => d.closed_at)?.id;
  const hasActiveChats = shown.some((d) => !d.closed_at);

  return (
    <main className="relative flex h-full flex-col px-4 pb-4 pt-6 sm:px-7 md:pb-8 md:pt-8">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold">{role === "client" ? "Chat" : "Messages"}</h1>
        <p className="mt-1 text-sm text-muted">
          {role === "client"
            ? "Talk with the engineer repairing each of your devices."
            : "Talk with the clients of the devices assigned to you."}
        </p>
      </div>

      {loading && <p className="mt-6 text-sm text-muted">Loading conversations...</p>}

      {error && (
        <p className="mt-6 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && devices.length === 0 && (
        <p className="mt-6 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted">
          {chatGone
            ? `This conversation is no longer available. Chats are deleted ${CHAT_RETENTION_DAYS} days after a repair is completed.`
            : "No conversations yet. A chat starts for every device at the service."}
        </p>
      )}

      {devices.length > 0 && (
        // min-h-0 lets this area shrink to the space that is left, so the parts inside can scroll.
        <div className="mt-6 flex min-h-0 flex-1 flex-col gap-4 md:flex-row">
          {/* Left: one button per device. A row on phones, a column with its own scroll on computers. */}
          <nav aria-label="Conversations" className="flex shrink-0 flex-col gap-2 md:min-h-0 md:w-72">
            {devices.length > 4 && (
              <>
                <label htmlFor="chat-search" className="sr-only">
                  Search conversations
                </label>
                <input
                  id="chat-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search"
                  className="h-10 w-full shrink-0 rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
                />
              </>
            )}

            <ul className="flex gap-2 overflow-x-auto pb-1 md:min-h-0 md:flex-1 md:flex-col md:overflow-y-auto md:overflow-x-hidden md:pb-0 md:pr-1">
              {shown.map((d) => {
                const active = d.id === selected?.id;
                return (
                  <Fragment key={d.id}>
                  {hasActiveChats && d.id === firstCompletedId && (
                    // A line between the two groups. Each completed chat also has the "Completed" label, so it is only for the eyes.
                    <li aria-hidden="true" className="flex shrink-0 items-center gap-2 text-xs font-semibold uppercase text-muted md:py-1">
                      <span className="h-6 w-px bg-border md:hidden" />
                      <span>Completed</span>
                      <span className="hidden h-px flex-1 bg-border md:block" />
                    </li>
                  )}
                  <li className="w-60 shrink-0 md:w-auto">
                    <button
                      type="button"
                      onClick={() => setSelectedId(d.id)}
                      aria-current={active ? "true" : undefined}
                      className={
                        "w-full rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent " +
                        (active ? "border-accent bg-accent-soft" : "border-border bg-surface hover:border-accent")
                      }
                    >
                      <div className="truncate text-sm font-semibold">{d.name}</div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="truncate text-xs text-muted">{otherName(d)}</span>
                        {/* A closed chat (closed_at is set) is marked "Completed" in the list */}
                        <StatusBadge status={d.closed_at ? "Completed" : d.status} />
                      </div>
                    </button>
                  </li>
                  </Fragment>
                );
              })}
              {shown.length === 0 && <li className="px-1 text-sm text-muted">No conversation matches.</li>}
            </ul>
          </nav>

          {/* Right: the conversation. It fills the rest of the screen; only the messages scroll. */}
          {selected ? (
            <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label={`Chat about ${selected.name}`}>
              <h2 className="mb-2 shrink-0 truncate font-semibold">
                {selected.name} <span className="font-normal text-muted">with {otherName(selected)}</span>
              </h2>
              <ChatPanel
                key={selected.id}
                deviceId={selected.id}
                otherName={otherName(selected)}
                closedAt={selected.closed_at}
              />
            </section>
          ) : (
            // The conversation that was open expired. Nothing is open until the user picks another one.
            <p
              role="status"
              className="min-w-0 flex-1 self-start rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted"
            >
              This conversation is no longer available. Chats are deleted {CHAT_RETENTION_DAYS} days after a repair is
              completed. Choose another conversation from the list.
            </p>
          )}
        </div>
      )}
    </main>
  );
}
