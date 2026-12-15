"use client";

import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { getMessages, getMyUserId, sendMessage, subscribeToMessages, type Message } from "@/lib/chat";
import { formatDateTime } from "@/lib/format";
import { errorMessage } from "@/lib/errors";

export default function ChatPanel({ deviceId, otherName }: { deviceId: string; otherName: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [myId, setMyId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  // Adds a message to the list, unless we already have it.
  // (When I send a message, it arrives twice: once from sendMessage, once from realtime.)
  function addMessage(message: Message) {
    setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
  }

  useEffect(() => {
    async function load() {
      try {
        setMyId(await getMyUserId());
        const old = await getMessages(deviceId);
        setMessages(old);
      } catch (err) {
        setError(errorMessage(err, "Could not load the messages."));
      } finally {
        setLoading(false);
      }
    }
    load();

    const stopListening = subscribeToMessages(deviceId, addMessage);
    return stopListening; 
  }, [deviceId]);

  // Every time a message is added, scroll to the newest one.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  async function handleSend(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault(); // stop the browser from reloading the page
    if (!text.trim() || sending) return;

    setSending(true);
    setError("");
    try {
      const saved = await sendMessage(deviceId, text);
      addMessage(saved);
      setText(""); // empty the box only if the message was really saved
    } catch (err) {
      setError(errorMessage(err, "Could not send the message."));
    }
    setSending(false);
  }

  return (
    <div className="flex h-[32rem] flex-col rounded-2xl border border-border bg-surface">
      {/* The messages */}
      <div className="flex-1 overflow-y-auto p-4" aria-live="polite">
        {loading && <p className="text-sm text-muted">Loading messages...</p>}

        {!loading && messages.length === 0 && (
          <p className="text-sm text-muted">No messages yet. Say hello to {otherName}.</p>
        )}

        <ul className="flex flex-col gap-3">
          {messages.map((m) => {
            const mine = m.sender_id === myId;
            return (
              <li key={m.id} className={mine ? "self-end text-right" : "self-start"}>
                <div
                  className={
                    "max-w-xs rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap sm:max-w-md " +
                    (mine ? "bg-accent text-on-accent" : "bg-grey-tint text-foreground")
                  }
                >
                  {m.body}
                </div>
                <div className="mt-1 text-xs text-muted">
                  {mine ? "You" : otherName} · {formatDateTime(m.created_at)}
                </div>
              </li>
            );
          })}
        </ul>
        <div ref={bottomRef} />
      </div>

      {error && (
        <p className="px-4 pb-2 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      {/* The box to write a new message */}
      <form onSubmit={handleSend} className="flex gap-2 border-t border-border p-3">
        <label htmlFor="message" className="sr-only">
          Message
        </label>
        <input
          id="message"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Write to ${otherName}...`}
          maxLength={2000}
          autoComplete="off"
          className="h-11 flex-1 rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
        />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          className="h-11 rounded-lg bg-accent px-5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {sending ? "Sending..." : "Send"}
        </button>
      </form>
    </div>
  );
}