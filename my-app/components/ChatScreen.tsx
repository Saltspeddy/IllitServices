"use client";

import { useEffect, useState } from "react";
import ChatPanel from "@/components/ChatPanel";
import { getDevices, type Device } from "@/lib/devices";
import { errorMessage } from "@/lib/errors";

// The whole chat page; a list of devices on the left, the conversation on the right.
// The client and the engineer see the same screen
export default function ChatScreen({ role }: { role: "client" | "engineer" }) {
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load my devices. RLS returns the client's own devices, or the engineer's assigned ones.
  useEffect(() => {
    async function load() {
      try {
        setDevices(await getDevices());
      } catch (err) {
        setError(errorMessage(err, "Could not load your devices."));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // Until someone clicks a device, show the first one.
  const selected = devices.find((d) => d.id === selectedId) ?? devices[0];

  // The name of the person on the other side of the chat.
  function otherName(d: Device) {
    const person = role === "client" ? d.engineer : d.client;
    return person?.full_name ?? (role === "client" ? "your engineer" : "the client");
  }

  return (
    <main className="relative h-full overflow-y-auto px-7 py-8">
      <h1 className="text-2xl font-bold">{role === "client" ? "Chat" : "Messages"}</h1>
      <p className="mt-1 text-sm text-muted">
        {role === "client"
          ? "Talk with the engineer repairing each of your devices."
          : "Talk with the clients of the devices assigned to you."}
      </p>

      {loading && <p className="mt-6 text-sm text-muted">Loading conversations...</p>}

      {error && (
        <p className="mt-6 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && devices.length === 0 && (
        <p className="mt-6 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted">
          No conversations yet. A chat starts for every device at the service.
        </p>
      )}

      {selected && (
        <div className="mt-6 flex flex-col gap-4 md:flex-row">
          {/* Left: one button per device */}
          <nav aria-label="Conversations" className="md:w-64 md:shrink-0">
            <ul className="flex flex-col gap-2">
              {devices.map((d) => {
                const active = d.id === selected.id;
                return (
                  <li key={d.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(d.id)}
                      aria-current={active ? "true" : undefined}
                      className={
                        "w-full rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent " +
                        (active ? "border-accent bg-accent-soft" : "border-border bg-surface hover:border-accent")
                      }
                    >
                      <div className="text-sm font-semibold">{d.name}</div>
                      <div className="text-xs text-muted">{otherName(d)}</div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Right: the conversation.*/}
          <section className="min-w-0 flex-1" aria-label={`Chat about ${selected.name}`}>
            <h2 className="mb-2 font-semibold">
              {selected.name} <span className="font-normal text-muted">with {otherName(selected)}</span>
            </h2>
            <ChatPanel key={selected.id} deviceId={selected.id} otherName={otherName(selected)} />
          </section>
        </div>
      )}
    </main>
  );
}